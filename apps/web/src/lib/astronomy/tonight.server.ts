import {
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

import type { City } from "@/lib/cities";
import { getFormatter } from "@/lib/format-time";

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
export interface Tonight {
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
  planets: VisiblePlanet[];
}

// 太陽低於此仰角（度）時，天色才暗到看得見行星與亮星
export const DARK_SKY_SUN_ALTITUDE = -6;

export const ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE = -18;
export const MIN_PLANET_ALTITUDE = 10;
const PRINCIPAL_PHASE_TOLERANCE = 6;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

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

// 該時刻在指定時區的時鐘讀數，以 UTC 毫秒表示，方便計算
function getWallClock(time: number, timeZone: string): number {
  const parts = getFormatter("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(time);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  return Date.UTC(
    read("year"),
    read("month") - 1,
    read("day"),
    read("hour"),
    read("minute"),
    read("second"),
  );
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

export function getMoonPhaseName(date: Date): MoonPhaseName {
  const angle = MoonPhase(date);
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
    if (best.altitude >= MIN_PLANET_ALTITUDE) {
      planets.push({ id, ...best, magnitude: Illumination(body, best.bestTime).mag });
    }
  }
  return planets.sort((a, b) => a.bestTime.getTime() - b.bestTime.getTime());
}

export function getTonight(now: Date, city: City): Tonight {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const nightStart = getNightStart(now, city);

  const searchRiseSet = (body: Body, direction: 1 | -1) =>
    SearchRiseSet(body, observer, direction, nightStart, 1)?.date ?? null;
  const searchTwilight = (direction: 1 | -1) =>
    SearchAltitude(Body.Sun, observer, direction, nightStart, 1, ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE)
      ?.date ?? null;

  return {
    sunset: searchRiseSet(Body.Sun, -1),
    duskEnd: searchTwilight(-1),
    dawnStart: searchTwilight(1),
    sunrise: searchRiseSet(Body.Sun, 1),
    moon: {
      phase: getMoonPhaseName(now),
      illumination: Illumination(Body.Moon, now).phase_fraction,
      moonrise: searchRiseSet(Body.Moon, 1),
      moonset: searchRiseSet(Body.Moon, -1),
    },
    planets: getVisiblePlanets(nightStart, observer),
  };
}
