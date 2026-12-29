import {
  Body,
  Illumination,
  Observer,
  SearchAltitude,
  SearchHourAngle,
  SearchRiseSet,
} from "astronomy-engine";

import { CLEAR_CLOUD_COVER, CLOUDY_CLOUD_COVER } from "@/lib/astronomy/stargazing.server";
import { getHorizontalPosition } from "@/lib/astronomy/tonight.server";
import { getDisplayKp } from "@/lib/aurora/display-kp";
import type { KpPeriod, StormScale } from "@/lib/aurora/kp-forecast.server";
import type { AuroraPlace } from "@/lib/aurora/places";
import { type ClearSkyChance, getClearSkyChance } from "@/lib/aurora/reach";
import type { KpWarning, Nowcast } from "@/lib/aurora/space-weather.server";
import { getLocalDate } from "@/lib/format-time";
import { getCloudCover, type WeatherForecast } from "@/lib/weather.server";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const HALF_HOUR = HOUR / 2;
const KP_PERIOD = 3 * HOUR;
const NIGHT_COUNT = 3;
// 逐時的預報沒有準到一小時，好的時段至少要這麼長才說很有機會
const MIN_GOOD_MS = 2 * HOUR;
// 太陽低於此仰角（度）才算天黑
const DARK_SUN_ALTITUDE = -12;

interface KpValue {
  kp: number;
  stormScale: StormScale | null;
  // 三天預報跟不上突然的變化，每分鐘的推估或 NOAA 的預警更高時寫它們的數字
  source: "forecast" | "nowcast" | "warning";
}

/** 一段時間裡最高的 Kp */
export interface HighestKp extends Omit<KpValue, "kp"> {
  max: number;
}

/**
 * 看到極光的機會：很有機會、有機會、機會不大、機會很小、會被雲擋住；預報不夠下結論時為 unknown。
 * 同一個時間的 Kp 與雲量都要符合才算，兩者分別在不同時間變好沒有用
 */
export type AuroraChance = ClearSkyChance | "cloudy" | "unknown";

/** 結論根據的一段時間：機會最好的一段；會被雲擋住時，是沒有雲的話機會最好的一段 */
export interface BestStretch {
  start: Date;
  end: Date;
  // 整個天黑時段（已經過去的不算）都一樣，不必挑時間
  isWholeNight: boolean;
  kp: HighestKp;
  // 平均雲量（%），沒有預報時為 null
  cloud: number | null;
  // 這段時間月亮在地平線上的情形
  moon: NightMoon["visibility"];
}

export interface NightMoon {
  // 夜晚中間時刻被照亮的比例，0 至 1
  illumination: number;
  // 天黑時段內月亮在地平線上的情形：整段、一部分、完全沒有
  visibility: "all" | "part" | "none";
}

interface NightConditions {
  chance: AuroraChance;
  // chance 為 unknown 時是 null
  best: BestStretch | null;
  // 整個天黑時段最高的 Kp 與平均雲量（%），已經過去的不算；完全沒有預報時為 null，
  // isPartial 代表預報只涵蓋一部分
  kp: (HighestKp & { isPartial: boolean }) | null;
  cloud: { average: number; isPartial: boolean } | null;
  moon: NightMoon;
}

/** 三天預報以外的來源，取不到的可以省略 */
interface NightSources {
  nowcast?: Nowcast | null;
  warnings?: KpWarning[];
  weather?: WeatherForecast | null;
}

// date 為這一晚所屬的當地日期（YYYY-MM-DD），由正午算起；夏末可能過了午夜才天黑，start 就落在隔天
export type AuroraNight =
  | ({ date: string; darkness: "night"; start: Date; end: Date } & NightConditions)
  // 正午的天色也夠暗，沒有起訖
  | ({ date: string; darkness: "allDay" } & NightConditions)
  // 永晝或整晚都有曙暮光，天空不夠暗
  | { date: string; darkness: "none" };

type Darkness = { type: "night" | "allDay"; start: Date; end: Date } | { type: "none" };

/** 太陽中天（當地真正的正午）到隔天中天之間天黑的時段；整天天黑時為整段 */
function getDarkness(noon: Date, nextNoon: Date, observer: Observer): Darkness {
  // 太陽在中天時最高，連這時都夠暗就是整天天黑
  if (getHorizontalPosition(Body.Sun, noon, observer).altitude < DARK_SUN_ALTITUDE) {
    return { type: "allDay", start: noon, end: nextNoon };
  }
  const limitDays = (nextNoon.getTime() - noon.getTime()) / DAY;
  const search = (direction: 1 | -1) =>
    SearchAltitude(Body.Sun, observer, direction, noon, limitDays, DARK_SUN_ALTITUDE)?.date;
  const start = search(-1);
  const end = search(1);
  return start && end ? { type: "night", start, end } : { type: "none" };
}

/** 天黑時段裡大約一小時的一段；沒有預報時 kp、clearChance 或 cloud 為 null */
interface Slot {
  start: number;
  end: number;
  // 最高的 Kp
  kp: KpValue | null;
  // 天空晴朗時的機會
  clearChance: ClearSkyChance | null;
  cloud: number | null;
}

// 由高到低
const LEVELS: ClearSkyChance[] = ["good", "fair", "low", "slim"];

/** 某個時刻可能的 Kp：三天預報、即時推估與當時有效的預警 */
function getKpValues(
  time: number,
  periods: KpPeriod[],
  now: Date,
  { nowcast, warnings = [] }: NightSources,
): KpValue[] {
  const values: KpValue[] = [];
  const period = periods.find(({ start, end }) => start.getTime() <= time && time < end.getTime());
  if (period) {
    values.push({ kp: period.kp, stormScale: period.stormScale, source: "forecast" });
  }
  // 推估代表目前的 3 小時；時段快結束時，至少再算一小時
  const periodStart = Math.floor(now.getTime() / KP_PERIOD) * KP_PERIOD;
  const isCurrent = time < Math.max(periodStart + KP_PERIOD, now.getTime() + HOUR);
  if (nowcast && isCurrent) {
    values.push({ kp: nowcast.kp, stormScale: nowcast.stormScale, source: "nowcast" });
    // 已經累積一小時以上的推估是實際的情形，比預警可靠
    if (now.getTime() - periodStart >= HOUR) return values;
  }
  for (const { kp, stormScale, from, until } of warnings) {
    if (from.getTime() <= time && time < until.getTime()) {
      values.push({ kp, stormScale, source: "warning" });
    }
  }
  return values;
}

/** 天空晴朗時的機會；預警只代表可能達到，不會只因為預警就說很有機會 */
function getClearChance(
  { kp, stormScale, source }: KpValue,
  place: Pick<AuroraPlace, "geomagneticLatitude">,
): ClearSkyChance {
  const chance = getClearSkyChance(place, getDisplayKp(kp, stormScale));
  return source === "warning" && chance === "good" ? "fair" : chance;
}

/** 以整點把 from 到 to 切成一段一段；頭尾不到半小時的併入相鄰的一段，各段取中間時刻的資料 */
function getSlots(
  from: number,
  to: number,
  place: Pick<AuroraPlace, "geomagneticLatitude">,
  periods: KpPeriod[],
  now: Date,
  sources: NightSources,
): Slot[] {
  const bounds = [from];
  const first = Math.ceil((from + HALF_HOUR) / HOUR) * HOUR;
  for (let at = first; at <= to - HALF_HOUR; at += HOUR) {
    bounds.push(at);
  }
  bounds.push(to);
  return bounds.slice(1).map((end, index) => {
    const start = bounds[index];
    const middle = (start + end) / 2;
    const values = getKpValues(middle, periods, now, sources);
    const chances = values.map((value) => getClearChance(value, place));
    return {
      start,
      end,
      kp: values.length > 0 ? values.reduce((a, b) => (b.kp > a.kp ? b : a)) : null,
      clearChance: LEVELS.find((level) => chances.includes(level)) ?? null,
      cloud: getCloudCover(sources.weather ?? null, new Date(middle)),
    };
  });
}

const getDuration = (slots: Slot[]) => slots.reduce((sum, { start, end }) => sum + end - start, 0);

/** 連續符合條件的時段裡最長的一段，一樣長時取最早的；都不符合時是空陣列 */
function getLongestRun(slots: Slot[], matches: (slot: Slot) => boolean): Slot[] {
  let longest: Slot[] = [];
  let current: Slot[] = [];
  for (const slot of slots) {
    current = matches(slot) ? [...current, slot] : [];
    if (getDuration(current) > getDuration(longest)) {
      longest = current;
    }
  }
  return longest;
}

function getHighestKp(slots: Slot[]): HighestKp | null {
  const values = slots.flatMap(({ kp }) => kp ?? []);
  if (values.length === 0) return null;
  const { kp: max, ...rest } = values.reduce((a, b) => (b.kp > a.kp ? b : a));
  return { max, ...rest };
}

/** 有預報的時段的平均雲量（%） */
function getAverageCloud(slots: Slot[]): number | null {
  const known = slots.filter(({ cloud }) => cloud !== null);
  if (known.length === 0) return null;
  const total = known.reduce((sum, slot) => sum + slot.cloud! * getDuration([slot]), 0);
  return Math.round(total / getDuration(known));
}

/** 機會最好的一段；都太遠而看不到時為 null */
function getBestRun(
  slots: Slot[],
  getChance: (slot: Slot) => AuroraChance | null,
): { chance: Exclude<ClearSkyChance, "slim">; stretch: Slot[] } | null {
  for (const chance of ["good", "fair", "low"] as const) {
    const stretch = getLongestRun(slots, (slot) => getChance(slot) === chance);
    if (stretch.length > 0) return { chance, stretch };
  }
  return null;
}

/** 逐段比對 Kp 與雲量，回傳結論與它根據的時段 */
function judge(slots: Slot[]): { chance: AuroraChance; stretch: Slot[] } {
  const unknown = { chance: "unknown" as const, stretch: [] };
  // 預報涵蓋不到一半時，不能當成整晚都這樣
  const isMostlyKnown = (known: Slot[]) => getDuration(known) >= getDuration(slots) / 2;
  const known = slots.filter(({ clearChance }) => clearChance);
  if (known.length === 0 || !isMostlyKnown(known)) {
    return unknown;
  }
  // 離極光帶太遠時，有沒有雲都看不到
  if (known.every(({ clearChance }) => clearChance === "slim")) {
    return { chance: "slim", stretch: known };
  }

  const covered = slots.filter(({ cloud }) => cloud !== null);
  const best = getBestRun(slots, ({ clearChance, cloud }) => {
    // 只有一部分時段有雲量預報時，不猜其他時段
    if (!clearChance || (covered.length > 0 && cloud === null)) return null;
    if (cloud !== null && cloud >= CLOUDY_CLOUD_COVER) return "cloudy";
    // 雲有空隙，或不知道有沒有雲時，最多只說有機會
    const isClear = cloud !== null && cloud < CLEAR_CLOUD_COVER;
    return clearChance === "good" && !isClear ? "fair" : clearChance;
  });
  if (best) {
    const isTooShort = best.chance === "good" && getDuration(best.stretch) < MIN_GOOD_MS;
    return isTooShort ? { ...best, chance: "fair" } : best;
  }

  // 看得到的時段都被雲擋住
  if (!isMostlyKnown(covered)) {
    return unknown;
  }
  if (covered.every(({ cloud }) => cloud! >= CLOUDY_CLOUD_COVER)) {
    return { chance: "cloudy", stretch: covered };
  }
  const hidden = getBestRun(slots, ({ clearChance, cloud }) =>
    cloud === null ? null : clearChance,
  );
  return hidden ? { chance: "cloudy", stretch: hidden.stretch } : unknown;
}

/** 月亮在這段時間是不是都在天上，看開頭、中間與最後一小時 */
function getMoonVisibility(slots: Slot[], observer: Observer): NightMoon["visibility"] {
  const isUp = [slots[0], slots[Math.floor(slots.length / 2)], slots.at(-1)!].map(
    ({ start, end }) => {
      const middle = new Date((start + end) / 2);
      return getHorizontalPosition(Body.Moon, middle, observer).altitude > 0;
    },
  );
  if (isUp.every(Boolean)) return "all";
  return isUp.some(Boolean) ? "part" : "none";
}

/** 天黑時段（已經過去的不算）的結論、最好的一段、最高的 Kp 與平均雲量 */
function getConditions(
  { start, end }: { start: Date; end: Date },
  place: Pick<AuroraPlace, "geomagneticLatitude">,
  observer: Observer,
  periods: KpPeriod[],
  now: Date,
  sources: NightSources,
): Omit<NightConditions, "moon"> {
  const from = Math.max(start.getTime(), now.getTime());
  const slots = getSlots(from, end.getTime(), place, periods, now, sources);
  const { chance, stretch } = judge(slots);
  const kp = getHighestKp(slots);
  const average = getAverageCloud(slots);
  return {
    chance,
    best:
      stretch.length > 0
        ? {
            start: new Date(stretch[0].start),
            end: new Date(stretch.at(-1)!.end),
            isWholeNight: stretch.length === slots.length,
            kp: getHighestKp(stretch)!,
            cloud: getAverageCloud(stretch),
            moon: getMoonVisibility(stretch, observer),
          }
        : null,
    kp: kp && { ...kp, isPartial: slots.some((slot) => !slot.kp) },
    cloud:
      average === null ? null : { average, isPartial: slots.some(({ cloud }) => cloud === null) },
  };
}

function getNightMoon(start: Date, end: Date, observer: Observer): NightMoon {
  const limitDays = (end.getTime() - start.getTime()) / DAY;
  const hasCrossing = [1, -1].some((direction) =>
    SearchRiseSet(Body.Moon, observer, direction, start, limitDays),
  );
  const middle = new Date((start.getTime() + end.getTime()) / 2);
  let visibility: NightMoon["visibility"] = "part";
  if (!hasCrossing) {
    // 月出月落以月面上緣計算，起訖時月亮可能剛好在地平線附近，因此看中間時刻
    const { altitude } = getHorizontalPosition(Body.Moon, middle, observer);
    visibility = altitude > 0 ? "all" : "none";
  }
  return { illumination: Illumination(Body.Moon, middle).phase_fraction, visibility };
}

/** 接下來三晚的觀賞條件與機會，正在進行的夜晚算第一晚；沒有 Kp 預報時 periods 為 null */
export function getAuroraNights(
  now: Date,
  place: Pick<AuroraPlace, "latitude" | "longitude" | "geomagneticLatitude" | "timeZone">,
  periods: KpPeriod[] | null,
  sources: NightSources = {},
): AuroraNight[] {
  const { latitude, longitude, timeZone } = place;
  const observer = new Observer(latitude, longitude, 0);
  const nights: AuroraNight[] = [];
  let noon = SearchHourAngle(Body.Sun, observer, 0, now, -1).time.date;

  while (nights.length < NIGHT_COUNT) {
    const nextNoon = SearchHourAngle(Body.Sun, observer, 0, new Date(noon.getTime() + DAY / 2)).time
      .date;
    const date = getLocalDate(noon, timeZone);
    const darkness = getDarkness(noon, nextNoon, observer);
    noon = nextNoon;

    if (darkness.type === "none") {
      // 不會天黑的日子過了午夜就算新的一天
      if (date >= getLocalDate(now, timeZone)) {
        nights.push({ date, darkness: "none" });
      }
      continue;
    }
    const { type, start, end } = darkness;
    if (end <= now) {
      continue;
    }
    const conditions: NightConditions = {
      ...getConditions({ start, end }, place, observer, periods ?? [], now, sources),
      moon: getNightMoon(start, end, observer),
    };
    if (type === "allDay") {
      nights.push({ date, darkness: type, ...conditions });
    } else {
      nights.push({ date, darkness: type, start, end, ...conditions });
    }
  }
  return nights;
}
