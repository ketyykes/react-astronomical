import {
  STREETS,
  type Street,
  type StreetId,
  type StreetSunset,
} from "@/lib/astronomy/street-sunsets";
import { addDays } from "@/lib/calendar-date";
import { roundToMinute } from "@/lib/format-time";
import { type DaySun, getDaySun, SUN_RADIUS } from "@/lib/live-sky/sun-light";

export type { Street };

const MINUTE = 60_000;
// 懸日前後各幾天拿來比較
const COMPARED_DAYS = 10;

/** 可以看的時刻：由太陽到達街道中間前幾分鐘，到天色變暗（分鐘）；再早太陽會在畫面外 */
export const START = -20;
export const END = 35;
/** 第一次看到時由這裡播到街道中間 */
export const OPENING = -14;

/** 太陽中心離街道中間不到這個角度時，就說在中間（度）；前後大約 5 分鐘 */
const MIDDLE = 0.5;

export type StreetDayKind = "before" | "first" | "second" | "third" | "after";

export interface StreetDay {
  kind: StreetDayKind;
  date: string;
  // 第 0 分鐘的時刻：懸日時是太陽到達街道中間，前後幾天是太陽到達同樣的高度
  time: number;
}

export function getStreet(id: StreetId): Street {
  return STREETS.find((street) => street.id === id)!;
}

/** 懸日的三天，以及前後各 10 天 */
export function getStreetDays({ street: id, days }: StreetSunset): StreetDay[] {
  const street = getStreet(id);
  const [first, second, third] = days;
  const level = getDaySun(second.time, street).altitude;

  /** 下午太陽降到 level 的時刻；傍晚的太陽只會越來越低 */
  function getCompared(kind: StreetDayKind, offset: number): StreetDay {
    const guess = second.time + offset * 24 * 60 * MINUTE;
    let from = guess - 120 * MINUTE;
    let to = guess + 120 * MINUTE;
    for (let step = 0; step < 16; step++) {
      const middle = (from + to) / 2;
      if (getDaySun(middle, street).altitude > level) from = middle;
      else to = middle;
    }
    return { kind, date: addDays(second.date, offset), time: roundToMinute(from) };
  }

  return [
    getCompared("before", -COMPARED_DAYS),
    { kind: "first", ...first },
    { kind: "second", ...second },
    { kind: "third", ...third },
    getCompared("after", COMPARED_DAYS),
  ];
}

/** 太陽離街道中間幾度，往右（偏北）為正 */
export const getOffset = (sun: DaySun, street: Street) => sun.azimuth - street.azimuth;

/** 太陽和街道的關係，寫在頁面上 */
export function getSunState(sun: DaySun, street: Street): "set" | "middle" | "left" | "right" {
  if (sun.altitude < -SUN_RADIUS) return "set";
  const offset = getOffset(sun, street);
  if (Math.abs(offset) < MIDDLE) return "middle";
  return offset < 0 ? "left" : "right";
}
