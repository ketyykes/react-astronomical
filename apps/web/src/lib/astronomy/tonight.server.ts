import {
  Body,
  Equator,
  Horizon,
  Illumination,
  MoonPhase,
  Observer,
  SearchAltitude,
  SearchRiseSet,
} from "astronomy-engine";

import type { City } from "@/lib/cities";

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

const ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE = -18;
const MIN_PLANET_ALTITUDE = 10;
const PRINCIPAL_PHASE_TOLERANCE = 6;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const SAMPLE_INTERVAL = 10 * MINUTE;

const PLANETS: { id: NakedEyePlanet; body: Body }[] = [
  { id: "mercury", body: Body.Mercury },
  { id: "venus", body: Body.Venus },
  { id: "mars", body: Body.Mars },
  { id: "jupiter", body: Body.Jupiter },
  { id: "saturn", body: Body.Saturn },
];

const PRINCIPAL_PHASES: MoonPhaseName[] = ["new", "firstQuarter", "full", "lastQuarter"];
const INTERMEDIATE_PHASES: MoonPhaseName[] = [
  "waxingCrescent",
  "waxingGibbous",
  "waningGibbous",
  "waningCrescent",
];

// 該時刻在指定時區的時鐘讀數，以 UTC 毫秒表示，方便計算
function getWallClock(time: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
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

// 觀測夜的起點：城市當地最近一次已過的正午
export function getNightStart(now: Date, city: City): Date {
  const wallClock = getWallClock(now.getTime(), city.timeZone);
  const wallNoon = Math.floor((wallClock - 12 * HOUR) / DAY) * DAY + 12 * HOUR;
  const estimate = now.getTime() - (wallClock - wallNoon);

  // 正午與現在之間若遇到日光節約時間轉換，估計值會差一小時，依當時的時鐘讀數修正
  const correction = wallNoon - getWallClock(estimate, city.timeZone);
  return new Date(Math.floor((estimate + correction) / 1000) * 1000);
}

// 天體中心的仰角與方位角（度），不含大氣折射
export function getHorizontalPosition(body: Body, date: Date, observer: Observer) {
  const { ra, dec } = Equator(body, date, observer, true, true);
  const { altitude, azimuth } = Horizon(date, observer, ra, dec);
  return { altitude, azimuth };
}

function getMoonPhaseName(date: Date): MoonPhaseName {
  const angle = MoonPhase(date);
  const nearestPrincipal = Math.round(angle / 90);

  if (Math.abs(angle - nearestPrincipal * 90) <= PRINCIPAL_PHASE_TOLERANCE) {
    return PRINCIPAL_PHASES[nearestPrincipal % 4];
  }
  return INTERMEDIATE_PHASES[Math.floor(angle / 90)];
}

function getVisiblePlanets(nightStart: Date, observer: Observer): VisiblePlanet[] {
  const darkTimes: Date[] = [];
  for (let elapsed = 0; elapsed < DAY; elapsed += SAMPLE_INTERVAL) {
    const date = new Date(nightStart.getTime() + elapsed);
    if (getHorizontalPosition(Body.Sun, date, observer).altitude < DARK_SKY_SUN_ALTITUDE) {
      darkTimes.push(date);
    }
  }

  const planets: VisiblePlanet[] = [];
  for (const { id, body } of PLANETS) {
    let best: { bestTime: Date; altitude: number; azimuth: number } | null = null;
    for (const date of darkTimes) {
      const position = getHorizontalPosition(body, date, observer);
      if (position.altitude >= MIN_PLANET_ALTITUDE && position.altitude > (best?.altitude ?? 0)) {
        best = { bestTime: date, ...position };
      }
    }
    if (best) {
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
