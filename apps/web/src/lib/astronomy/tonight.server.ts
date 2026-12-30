import {
  type AstroTime,
  Body,
  Equator,
  Horizon,
  Illumination,
  MoonPhase,
  Observer,
  SearchAltitude,
  SearchHourAngle,
  SearchRiseSet,
} from "astronomy-engine";

import { toInstant } from "@/lib/astronomy/sky-time";
import type { City } from "@/lib/cities";
import { getWallClock, roundToMinute } from "@/lib/format-time";

export type MoonPhaseName =
  | "new"
  | "waxingCrescent"
  | "firstQuarter"
  | "waxingGibbous"
  | "full"
  | "waningGibbous"
  | "lastQuarter"
  | "waningCrescent";

export type NakedEyePlanet = "mercury" | "venus" | "mars" | "jupiter" | "saturn";

export interface VisiblePlanet {
  id: NakedEyePlanet;
  bestTime: Date;
  altitude: number;
  azimuth: number;
  magnitude: number;
}

// 當晚沒有發生的時刻為 null；duskEnd 與 dawnStart 以太陽在地平線下 18 度為準
export interface NightTimes {
  sunset: Date | null;
  duskEnd: Date | null;
  dawnStart: Date | null;
  sunrise: Date | null;
  moon: {
    phase: MoonPhaseName;
    illumination: number;
    moonrise: Date | null;
    moonset: Date | null;
  };
}

export interface Tonight extends NightTimes {
  planets: VisiblePlanet[];
}

// 太陽低於此仰角（度）時，天色才暗到看得見行星與亮星
export const DARK_SKY_SUN_ALTITUDE = -6;

export const ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE = -18;
export const MIN_PLANET_ALTITUDE = 10;
// 行星在天上的時間（毫秒）比這更短時來不及找，視為看不到
export const MIN_PLANET_DURATION = 5 * 60_000;
const PRINCIPAL_PHASE_TOLERANCE = 6;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// 地球自轉使仰角每小時最多變化約 15 度，最高時高過這個仰角（度）就一定夠久，不必找起訖
const LONG_ENOUGH_ALTITUDE = MIN_PLANET_ALTITUDE + (15.1 * MIN_PLANET_DURATION) / HOUR;

export const PLANETS: { id: NakedEyePlanet; body: Body }[] = [
  { id: "mercury", body: Body.Mercury },
  { id: "venus", body: Body.Venus },
  { id: "mars", body: Body.Mars },
  { id: "jupiter", body: Body.Jupiter },
  { id: "saturn", body: Body.Saturn },
];

const PRINCIPAL_PHASES: MoonPhaseName[] = ["new", "firstQuarter", "full", "lastQuarter"];
// 依黃經差每 90 度一個，介於朔弦望之間
export const INTERMEDIATE_PHASES: MoonPhaseName[] = [
  "waxingCrescent",
  "waxingGibbous",
  "waningGibbous",
  "waningCrescent",
];

/** 天文事件的時刻，四捨五入到分；沒有發生時為 null */
export function toMinute(event: AstroTime | null): Date | null {
  return event && new Date(roundToMinute(event.date.getTime()));
}

// 城市當地最近一次已過的正午
export function getLatestNoon(now: Date, city: City): Date {
  const wallClock = getWallClock(now.getTime(), city.timeZone);
  const wallNoon = Math.floor((wallClock - 12 * HOUR) / DAY) * DAY + 12 * HOUR;
  const estimate = now.getTime() - (wallClock - wallNoon);

  // 正午與現在之間若遇到日光節約時間轉換，估計值會差一小時，依當時的時鐘讀數修正
  const correction = wallNoon - getWallClock(estimate, city.timeZone);
  return new Date(Math.floor((estimate + correction) / 1000) * 1000);
}

/** 某一天下午的時刻，用來取得那天晚上的觀測夜 */
export function getAfternoon(date: string, { timeZone }: City): Date {
  return new Date(toInstant({ date, time: "13:00" }, timeZone));
}

// 觀測夜的起點（當地正午）；當夜日出後即改用即將到來的觀測夜
export function getNightStart(now: Date, city: City): Date {
  const noon = getLatestNoon(now, city);
  const observer = new Observer(city.latitude, city.longitude, 0);
  const sunrise = SearchRiseSet(Body.Sun, observer, 1, noon, 1)?.date;

  if (sunrise && now >= sunrise) {
    // 相鄰正午相隔 23 至 25 小時，多加一小時可確保日光節約時間轉換日也會跨到隔日正午
    return getLatestNoon(new Date(noon.getTime() + 25 * HOUR), city);
  }
  return noon;
}

// 天體中心的仰角與方位角（度），不含大氣折射
export function getHorizontalPosition(body: Body, date: Date, observer: Observer) {
  const { ra, dec } = Equator(body, date, observer, true, true);
  const { altitude, azimuth } = Horizon(date, observer, ra, dec);
  return { altitude, azimuth };
}

/** 月相角（度，0 新月、180 滿月）的名稱；朔弦望前後約半天都算 */
export function getPhaseName(angle: number): MoonPhaseName {
  const nearestPrincipal = Math.round(angle / 90);

  if (Math.abs(angle - nearestPrincipal * 90) <= PRINCIPAL_PHASE_TOLERANCE) {
    return PRINCIPAL_PHASES[nearestPrincipal % 4];
  }
  return INTERMEDIATE_PHASES[Math.floor(angle / 90)];
}

// 天黑期間仰角最高的時刻與當時的位置
export function getBestPosition(body: Body, darkStart: Date, darkEnd: Date, observer: Observer) {
  // 仰角在中天（時角 0）時最大；中天不在天黑期間時，最佳時刻必為天黑的起點或終點。
  // 逐時取樣約需 5 毫秒，直接求中天可大幅減少 Workers 的 CPU 時間
  const transit = SearchHourAngle(body, observer, 0, darkStart).time.date;
  const candidates = transit <= darkEnd ? [transit] : [darkStart, darkEnd];
  const [best] = candidates
    .map((bestTime) => ({ bestTime, ...getHorizontalPosition(body, bestTime, observer) }))
    .sort((a, b) => b.altitude - a.altitude);
  return best;
}

// 包含最佳時刻的那一段。黃昏與黎明各有一段時只取較高的一段；
// 仰角門檻為 10 度，支援的城市在 1900 至 2040 年間不會出現兩段
export function getPlanetWindow(
  body: Body,
  bestTime: Date,
  darkStart: Date,
  darkEnd: Date,
  observer: Observer,
) {
  const searchCrossing = (direction: 1 | -1, limit: Date) => {
    const limitDays = (limit.getTime() - bestTime.getTime()) / DAY;
    return (
      SearchAltitude(body, observer, direction, bestTime, limitDays, MIN_PLANET_ALTITUDE)?.date ??
      limit
    );
  };
  return { start: searchCrossing(1, darkStart), end: searchCrossing(-1, darkEnd) };
}

export function getVisiblePlanets(nightStart: Date, observer: Observer): VisiblePlanet[] {
  const searchDarkSky = (direction: 1 | -1) =>
    SearchAltitude(Body.Sun, observer, direction, nightStart, 1, DARK_SKY_SUN_ALTITUDE)?.date;
  const darkStart = searchDarkSky(-1);
  const darkEnd = searchDarkSky(1);
  if (!darkStart || !darkEnd) {
    return [];
  }

  const planets: VisiblePlanet[] = [];
  for (const { id, body } of PLANETS) {
    const best = getBestPosition(body, darkStart, darkEnd, observer);
    if (best.altitude < MIN_PLANET_ALTITUDE) continue;

    if (best.altitude < LONG_ENOUGH_ALTITUDE) {
      const { start, end } = getPlanetWindow(body, best.bestTime, darkStart, darkEnd, observer);
      if (end.getTime() - start.getTime() < MIN_PLANET_DURATION) continue;
    }
    planets.push({
      id,
      ...best,
      bestTime: new Date(roundToMinute(best.bestTime.getTime())),
      magnitude: Illumination(body, best.bestTime).mag,
    });
  }
  return planets.sort((a, b) => a.bestTime.getTime() - b.bestTime.getTime());
}

function getMoon(now: Date, nightStart: Date, observer: Observer): NightTimes["moon"] {
  const searchRiseSet = (direction: 1 | -1) =>
    toMinute(SearchRiseSet(Body.Moon, observer, direction, nightStart, 1));
  return {
    phase: getPhaseName(MoonPhase(now)),
    illumination: Illumination(Body.Moon, now).phase_fraction,
    moonrise: searchRiseSet(1),
    moonset: searchRiseSet(-1),
  };
}

/** 只算今晚的月亮，結果與 getTonight() 相同 */
export function getTonightMoon(now: Date, city: City): NightTimes["moon"] {
  const observer = new Observer(city.latitude, city.longitude, 0);
  return getMoon(now, getNightStart(now, city), observer);
}

export function getTonight(now: Date, city: City): Tonight {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const nightStart = getNightStart(now, city);

  const searchSun = (direction: 1 | -1) =>
    toMinute(SearchRiseSet(Body.Sun, observer, direction, nightStart, 1));
  const searchTwilight = (direction: 1 | -1) =>
    toMinute(
      SearchAltitude(
        Body.Sun,
        observer,
        direction,
        nightStart,
        1,
        ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE,
      ),
    );

  return {
    sunset: searchSun(-1),
    duskEnd: searchTwilight(-1),
    dawnStart: searchTwilight(1),
    sunrise: searchSun(1),
    moon: getMoon(now, nightStart, observer),
    planets: getVisiblePlanets(nightStart, observer),
  };
}
