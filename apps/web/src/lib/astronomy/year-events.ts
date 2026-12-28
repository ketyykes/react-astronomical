import type { City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

// 行星大事的資料（planet-events-data.json）涵蓋的年份
const FIRST_YEAR = 2026;
const LAST_YEAR = 2035;

/** 有整年天象頁面的年份 */
export const CALENDAR_YEARS = Array.from(
  { length: LAST_YEAR - FIRST_YEAR + 1 },
  (_, index) => FIRST_YEAR + index,
);

/** 網址上的年份；不是四位數字或超出範圍時為 null */
export function parseCalendarYear(value: string): number | null {
  return CALENDAR_YEARS.find((year) => String(year) === value) ?? null;
}

/** 現在該看哪一年：城市當地的今年，12 月起為下一年 */
export function getCalendarYear(now: Date, city: City): number {
  const [year, month] = getLocalDate(now, city.timeZone).split("-").map(Number);
  return Math.min(month === 12 ? year + 1 : year, LAST_YEAR);
}
