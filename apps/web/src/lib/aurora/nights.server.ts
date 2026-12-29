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
import { type ClearSkyChance, getClearSkyChance, isDim } from "@/lib/aurora/reach";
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
  // 這段時間的好壞（SlotRank），用來和另一晚比較；機會很小或被雲擋住時為 0
  rank: number;
  // 整個天黑時段（已經過去的不算）都一樣，不必挑時間
  isWholeNight: boolean;
  kp: HighestKp;
  // 平均雲量（%），沒有預報時為 null
  cloud: number | null;
  // 這段時間月亮在地平線上的情形
  moon: MoonPresence;
}

/** 天黑時段內月亮在地平線上的情形：整段、一部分、完全沒有 */
export type MoonPresence = "all" | "part" | "none";

export interface NightMoon {
  // 夜晚中間時刻被照亮的比例，0 至 1
  illumination: number;
  visibility: MoonPresence;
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

/** 天黑時段裡大約一小時的一段；沒有預報時 kp、clearRank 或 cloud 為 null */
interface Slot {
  start: number;
  end: number;
  // 最高的 Kp
  kp: KpValue | null;
  // 天空晴朗時的好壞
  clearRank: SlotRank | null;
  cloud: number | null;
}

/**
 * 一段時間的好壞：5 很有機會；4 有機會，Kp 3 以上；3 有機會，但很暗；2 機會不大，要很亮；1 機會不大，又很暗；
 * 0 看不到。同樣是有機會，磁暴的一小時和平靜的一整晚要分開
 */
type SlotRank = 0 | 1 | 2 | 3 | 4 | 5;

const CLOUDED_GOOD_RANK = 4;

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
  const periodEnd = periodStart + KP_PERIOD;
  if (nowcast && time < Math.max(periodEnd, now.getTime() + HOUR)) {
    values.push({ kp: nowcast.kp, stormScale: nowcast.stormScale, source: "nowcast" });
    // 目前的 3 小時已經累積一小時以上時，推估是實際的情形，比預警可靠
    if (time < periodEnd && now.getTime() - periodStart >= HOUR) return values;
  }
  for (const { kp, stormScale, from, until } of warnings) {
    if (from.getTime() <= time && time < until.getTime()) {
      values.push({ kp, stormScale, source: "warning" });
    }
  }
  return values;
}

/** 天空晴朗時的好壞；預警只代表可能達到，不會只因為預警就說很有機會 */
function getClearRank(
  { kp, stormScale, source }: KpValue,
  place: Pick<AuroraPlace, "geomagneticLatitude">,
): SlotRank {
  const value = getDisplayKp(kp, stormScale);
  const chance = getClearSkyChance(place, value);
  if (chance === "slim") return 0;
  if (chance === "good") return source === "warning" ? CLOUDED_GOOD_RANK : 5;
  if (chance === "fair") return isDim(value) ? 3 : 4;
  return isDim(value) ? 1 : 2;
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
    const ranks = values.map((value) => getClearRank(value, place));
    return {
      start,
      end,
      kp: values.length > 0 ? values.reduce((a, b) => (b.kp > a.kp ? b : a)) : null,
      clearRank: ranks.length > 0 ? (Math.max(...ranks) as SlotRank) : null,
      cloud: getCloudCover(sources.weather ?? null, new Date(middle)),
    };
  });
}

const getDuration = (slots: Slot[]) => slots.reduce((sum, { start, end }) => sum + end - start, 0);

/** 連續符合條件的時段，由早到晚 */
function getRuns(slots: Slot[], matches: (slot: Slot) => boolean): Slot[][] {
  const runs: Slot[][] = [];
  for (const [index, slot] of slots.entries()) {
    if (!matches(slot)) continue;
    if (index > 0 && matches(slots[index - 1])) runs.at(-1)!.push(slot);
    else runs.push([slot]);
  }
  return runs;
}

/** 最長的一段，一樣長時取最早的 */
function getLongestRun(slots: Slot[], matches: (slot: Slot) => boolean): Slot[] {
  return getRuns(slots, matches).reduce((longest, run) =>
    getDuration(run) > getDuration(longest) ? run : longest,
  );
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

const CHANCES: AuroraChance[] = ["slim", "low", "low", "fair", "fair", "good"];

/** 逐段比對 Kp 與雲量，回傳結論、它根據的時段與那段時間的好壞；hasWeather 是有沒有取到雲量預報 */
function judge(
  slots: Slot[],
  hasWeather: boolean,
): { chance: AuroraChance; stretch: Slot[]; rank: SlotRank } {
  const unknown = { chance: "unknown" as const, stretch: [], rank: 0 as const };
  // 預報涵蓋不到一半時，不能當成整晚都這樣
  const isMostlyKnown = (known: Slot[]) =>
    known.length > 0 && getDuration(known) >= getDuration(slots) / 2;
  if (!isMostlyKnown(slots.filter(({ clearRank }) => clearRank !== null))) {
    return unknown;
  }
  const highest = Math.max(...slots.map(({ clearRank }) => clearRank ?? 0));
  if (highest === 0) {
    // 離極光帶太遠，有沒有雲都看不到
    return { chance: "slim", stretch: slots, rank: 0 };
  }
  const covered = slots.filter(({ cloud }) => cloud !== null);
  if (hasWeather && !isMostlyKnown(covered)) {
    return unknown;
  }

  const ranks = new Map(slots.map((slot) => [slot, getRank(slot, hasWeather)]));
  const rank = Math.max(...ranks.values()) as SlotRank;
  if (rank > 0) {
    const stretch = getLongestRun(slots, (slot) => ranks.get(slot) === rank);
    if (rank < 5 || getDuration(stretch) >= MIN_GOOD_MS) {
      return { chance: CHANCES[rank], stretch, rank };
    }
    // 太短時不說很有機會，前後 Kp 也夠高的時段一起算
    const lively = getRuns(slots, (slot) => ranks.get(slot)! >= CLOUDED_GOOD_RANK);
    return { chance: "fair", stretch: lively.find((run) => run.includes(stretch[0]))!, rank };
  }

  // 知道的時段都有雲
  if (covered.every(({ cloud }) => cloud! >= CLOUDY_CLOUD_COVER)) {
    return { chance: "cloudy", stretch: slots, rank: 0 };
  }
  // 看得到的時段都被雲擋住。更好的時段還沒有雲量預報時，不能說哪一段最有機會
  const hidden = Math.max(...covered.map(({ clearRank }) => clearRank ?? 0));
  if (hidden < highest) {
    return unknown;
  }
  const stretch = getLongestRun(
    slots,
    ({ clearRank, cloud }) => cloud !== null && clearRank === hidden,
  );
  return { chance: "cloudy", stretch, rank: 0 };
}

/** 加上雲量之後的好壞 */
function getRank({ clearRank, cloud }: Slot, hasWeather: boolean): SlotRank {
  if (!clearRank || (hasWeather && cloud === null)) return 0;
  if (cloud !== null && cloud >= CLOUDY_CLOUD_COVER) return 0;
  // 雲有空隙，或不知道有沒有雲時，最多只說有機會
  const isClear = cloud !== null && cloud < CLEAR_CLOUD_COVER;
  return clearRank === 5 && !isClear ? CLOUDED_GOOD_RANK : clearRank;
}

/** 整個天黑時段裡，月亮在地平線上的起訖 */
function getMoonIntervals(start: Date, end: Date, observer: Observer): [number, number][] {
  const limitDays = (end.getTime() - start.getTime()) / DAY;
  const search = (direction: 1 | -1) =>
    SearchRiseSet(Body.Moon, observer, direction, start, limitDays)?.date.getTime();
  const [from, to] = [start.getTime(), end.getTime()];
  const rise = search(1);
  const set = search(-1);
  if (rise !== undefined && set !== undefined) {
    return rise < set
      ? [[rise, set]]
      : [
          [from, set],
          [rise, to],
        ];
  }
  if (rise !== undefined) return [[rise, to]];
  if (set !== undefined) return [[from, set]];
  // 月出月落以月面上緣計算，起訖時月亮可能剛好在地平線附近，因此看中間時刻
  const middle = new Date((from + to) / 2);
  return getHorizontalPosition(Body.Moon, middle, observer).altitude > 0 ? [[from, to]] : [];
}

function getMoonPresence(intervals: [number, number][], start: number, end: number): MoonPresence {
  const up = intervals.reduce(
    (sum, [from, to]) => sum + Math.max(Math.min(to, end) - Math.max(from, start), 0),
    0,
  );
  if (up === 0) return "none";
  return up >= end - start ? "all" : "part";
}

/** 天黑時段（已經過去的不算）的結論、最好的一段、最高的 Kp 與平均雲量，以及整晚的月光 */
function getConditions(
  { start, end }: { start: Date; end: Date },
  observer: Observer,
  place: Pick<AuroraPlace, "geomagneticLatitude">,
  periods: KpPeriod[],
  now: Date,
  sources: NightSources,
): NightConditions {
  const from = Math.max(start.getTime(), now.getTime());
  const slots = getSlots(from, end.getTime(), place, periods, now, sources);
  const { chance, stretch, rank } = judge(slots, Boolean(sources.weather));
  const kp = getHighestKp(slots);
  const average = getAverageCloud(slots);
  const moon = getMoonIntervals(start, end, observer);
  const middle = new Date((start.getTime() + end.getTime()) / 2);

  let best: BestStretch | null = null;
  if (stretch.length > 0) {
    const [first, last] = [stretch[0].start, stretch.at(-1)!.end];
    best = {
      start: new Date(first),
      end: new Date(last),
      rank,
      isWholeNight: stretch.length === slots.length,
      kp: getHighestKp(stretch)!,
      cloud: getAverageCloud(stretch),
      moon: getMoonPresence(moon, first, last),
    };
  }
  return {
    chance,
    best,
    kp: kp && { ...kp, isPartial: slots.some((slot) => !slot.kp) },
    cloud:
      average === null ? null : { average, isPartial: slots.some(({ cloud }) => cloud === null) },
    moon: {
      illumination: Illumination(Body.Moon, middle).phase_fraction,
      visibility: getMoonPresence(moon, start.getTime(), end.getTime()),
    },
  };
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
    const conditions = getConditions({ start, end }, observer, place, periods ?? [], now, sources);
    if (type === "allDay") {
      nights.push({ date, darkness: type, ...conditions });
    } else {
      nights.push({ date, darkness: type, start, end, ...conditions });
    }
  }
  return nights;
}
