import {
  Body,
  GeoVector,
  MakeTime,
  RotateVector,
  Rotation_EQJ_ECL,
  SearchSunLongitude,
  SunPosition,
} from "astronomy-engine";

import { getSunConstellation } from "@/lib/astronomy/birthday.server";
import { ECLIPTIC_CONSTELLATIONS } from "@/lib/astronomy/ecliptic-constellations";
import { getLatestNoon } from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { getDaysBetween, getLocalDate } from "@/lib/format-time";

import { type EclipticId, type SignId, SIGNS } from "./signs";

/** 太陽在某個星座的期間，頭尾兩天都算 */
export interface Period {
  from: string;
  to: string;
}

// 太陽在任何一個星座或占星星座都不到 50 天
const MAX_DAYS = 50;
const DEGREES_PER_SIGN = 30;

/** 依城市當地正午太陽的位置，決定每一天是哪個星座 */
function createDays(city: City) {
  // 當天 23:00 UTC 在 UTC-11 至 UTC+12 的城市，最近一次已過的正午都屬於當天
  const getNoon = (date: string) => getLatestNoon(new Date(`${date}T23:00:00Z`), city);
  return {
    getNoon,
    getConstellation: (date: string) => getSunConstellation(getNoon(date)) as EclipticId,
    getSign: (date: string) =>
      SIGNS[Math.floor(SunPosition(getNoon(date)).elon / DEGREES_PER_SIGN) % SIGNS.length],
  };
}

/** 從 date 往前（-1）或往後（1），仍在同一個星座的最後一天 */
function findEdge(date: string, direction: 1 | -1, getId: (date: string) => string): string {
  const id = getId(date);
  let same = 0;
  let different = MAX_DAYS;
  while (different - same > 1) {
    const middle = Math.floor((same + different) / 2);
    if (getId(addDays(date, middle * direction)) === id) same = middle;
    else different = middle;
  }
  return addDays(date, same * direction);
}

function getPeriod(date: string, getId: (date: string) => string): Period {
  return { from: findEdge(date, -1, getId), to: findEdge(date, 1, getId) };
}

/** 太陽中心的黃經（度，J2000），以及同名的占星星座因為歲差而偏離多少 */
function getSunDirection(noon: Date) {
  const { x, y } = RotateVector(Rotation_EQJ_ECL(), GeoVector(Body.Sun, noon, true));
  const longitude = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  // 占星從當年的春分點量起，比 J2000 的春分點多或少一點
  const shift = ((SunPosition(noon).elon - longitude + 540) % 360) - 180;
  return { longitude, shift };
}

/** date 那天太陽在哪個星座，以及從那時起一年內經過的 13 個；date 為 null 時是今天 */
export function getSunConstellations(date: string | null, city: City, now: Date) {
  const today = getLocalDate(now, city.timeZone);
  const shown = date ?? today;
  const { getNoon, getConstellation, getSign } = createDays(city);

  // 占星的星座比同名的星座早大約一個月，從這次經過往前找，就是同一輪的
  function getSignPeriod(id: SignId, from: string): Period {
    const middle = (SIGNS.indexOf(id) + 0.5) * DEGREES_PER_SIGN;
    const time = SearchSunLongitude(middle, MakeTime(getNoon(addDays(from, -60))), 70)!;
    return getPeriod(getLocalDate(time.date, city.timeZone), getSign);
  }

  const constellations = [];
  let period = getPeriod(shown, getConstellation);
  for (const _ of ECLIPTIC_CONSTELLATIONS) {
    const id = getConstellation(period.from);
    constellations.push({
      id,
      ...period,
      days: getDaysBetween(period.from, period.to) + 1,
      sign: id === "oph" ? null : getSignPeriod(id, period.from),
    });
    const next = addDays(period.to, 1);
    period = { from: next, to: findEdge(next, 1, getConstellation) };
  }

  return {
    date: shown,
    today,
    sun: getSunDirection(getNoon(shown)),
    sign: getSign(shown),
    constellations,
  };
}

export type SunConstellations = ReturnType<typeof getSunConstellations>;
export type SunConstellation = SunConstellations["constellations"][number];
