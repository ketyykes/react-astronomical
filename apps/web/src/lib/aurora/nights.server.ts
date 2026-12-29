import {
  Body,
  Illumination,
  Observer,
  SearchAltitude,
  SearchHourAngle,
  SearchRiseSet,
} from "astronomy-engine";

import {
  rateDarkHours,
  type StargazingRating,
  type StargazingWindow,
} from "@/lib/astronomy/stargazing.server";
import { getHorizontalPosition } from "@/lib/astronomy/tonight.server";
import { getPeakKp, type KpPeriod, type StormScale } from "@/lib/aurora/kp-forecast.server";
import type { AuroraPlace } from "@/lib/aurora/places";
import { type AuroraReach, getOvalDistance, getReach } from "@/lib/aurora/reach";
import { getStormScale, type KpWarning, type Nowcast } from "@/lib/aurora/space-weather.server";
import { getLocalDate } from "@/lib/format-time";
import { getCloudCover, type WeatherForecast } from "@/lib/weather.server";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const NIGHT_COUNT = 3;
// 四捨五入後是 Kp 3 以上，極光才比較亮、比較活躍；NOAA 說 Kp 0 到 2 時很暗、不太活動
const LIVELY_KP = 2.5;
// 太陽低於此仰角（度）才算天黑
const DARK_SUN_ALTITUDE = -12;

export interface NightKp {
  // 天黑時段內預報的最高 Kp；進行中的夜晚只看還沒過去的部分
  max: number;
  stormScale: StormScale | null;
  // 預報只涵蓋這一晚的一部分
  isPartial: boolean;
  // 三天預報跟不上突然的變化；最高的數字來自每分鐘的推估或 NOAA 的預警時才有
  source?: "nowcast" | "warning";
}

/** 天黑時段的雲量，標準和觀星天氣相同 */
export interface NightClouds {
  rating: StargazingRating;
  // 雲最少的時段；整晚多雲或沒有預報時為 null
  window: StargazingWindow | null;
  // 還沒過去的時段裡最低的雲量（%），沒有預報時為 null
  minCloud: number | null;
  // 逐時預報只涵蓋這一晚的一部分
  isPartial: boolean;
}

/**
 * 看到極光的機會：很有機會、有機會、機會不大、機會很小、會被雲擋住；沒有 Kp 預報時為 unknown。
 * 結論寧可保守：沒有雲量預報或雲有空隙時，最多是有機會
 */
export type AuroraChance = "good" | "fair" | "low" | "slim" | "cloudy" | "unknown";

export interface NightMoon {
  // 夜晚中間時刻被照亮的比例，0 至 1
  illumination: number;
  // 天黑時段內月亮在地平線上的情形：整段、一部分、完全沒有
  visibility: "all" | "part" | "none";
}

interface NightConditions {
  // 沒有任何預報涵蓋時為 null
  kp: NightKp | null;
  clouds: NightClouds;
  moon: NightMoon;
  // 極光相對於地點的位置，與離極光帶邊緣多遠（地磁緯度，度）；沒有 Kp 時為 null
  reach: AuroraReach | null;
  distance: number | null;
  chance: AuroraChance;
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

function getForecastKp(periods: KpPeriod[], from: Date, to: Date): NightKp | null {
  const peak = getPeakKp(periods, from, to);
  if (!peak) {
    return null;
  }
  const covered = periods.reduce((sum, { start, end }) => {
    const overlap =
      Math.min(end.getTime(), to.getTime()) - Math.max(start.getTime(), from.getTime());
    return sum + Math.max(overlap, 0);
  }, 0);
  return {
    max: peak.kp,
    stormScale: peak.stormScale,
    isPartial: covered < to.getTime() - from.getTime(),
  };
}

/** 還沒過去的天黑時段裡最高的 Kp，取三天預報、正在天黑時的推估與有效預警中最高的 */
function getNightKp(
  periods: KpPeriod[],
  { start, end }: { start: Date; end: Date },
  now: Date,
  { nowcast, warnings = [] }: NightSources,
): NightKp | null {
  const from = start > now ? start : now;
  let kp = getForecastKp(periods, from, end);
  if (!kp) return null;

  if (nowcast && start <= now && nowcast.kp > kp.max) {
    kp = { ...kp, max: nowcast.kp, stormScale: nowcast.stormScale, source: "nowcast" };
  }
  for (const warning of warnings) {
    if (warning.from < end && warning.until > from && warning.kp > kp.max) {
      kp = {
        ...kp,
        max: warning.kp,
        stormScale: getStormScale(warning.kp),
        source: "warning",
      };
    }
  }
  return kp;
}

function getNightClouds(
  dark: { start: Date; end: Date },
  now: Date,
  weather: WeatherForecast | null = null,
): NightClouds {
  const hours: { time: Date; cloud: number | null }[] = [];
  for (
    let at = Math.floor(dark.start.getTime() / HOUR) * HOUR;
    at < dark.end.getTime();
    at += HOUR
  ) {
    const time = new Date(at);
    hours.push({ time, cloud: getCloudCover(weather, time) });
  }
  const { rating, window, minCloud, isTooLate, forecastEnd } = rateDarkHours(hours, dark, now);
  return {
    // 離天亮不到 2 小時，觀星不列為適合；但極光只要天空晴朗，很短的時間也看得到
    rating: isTooLate ? "good" : rating,
    window,
    minCloud,
    isPartial: forecastEnd !== null,
  };
}

function getChance(
  kp: NightKp | null,
  reach: AuroraReach | null,
  clouds: NightClouds,
): AuroraChance {
  if (!kp || !reach) return "unknown";
  if (reach === "beyond") return "slim";
  // 雲後面的極光再強也看不到
  if (clouds.rating === "poor") return "cloudy";
  if (reach === "distant") return "low";
  const isLively = reach === "overhead" && kp.max >= LIVELY_KP;
  return isLively && clouds.rating === "good" ? "good" : "fair";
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

/** 接下來三晚的觀賞條件，正在進行的夜晚算第一晚；沒有 Kp 預報時 periods 為 null */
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
    const kp = periods && getNightKp(periods, { start, end }, now, sources);
    const clouds = getNightClouds({ start, end }, now, sources.weather);
    const distance = kp && getOvalDistance(place, kp.max);
    const reach = distance === null ? null : getReach(distance);
    const conditions: NightConditions = {
      kp,
      clouds,
      moon: getNightMoon(start, end, observer),
      reach,
      distance,
      chance: getChance(kp, reach, clouds),
    };
    if (type === "allDay") {
      nights.push({ date, darkness: type, ...conditions });
    } else {
      nights.push({ date, darkness: type, start, end, ...conditions });
    }
  }
  return nights;
}
