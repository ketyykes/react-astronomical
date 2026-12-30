import {
  FIRST_STREET_YEAR,
  getStreetSunsets,
  getUpcomingStreetSunsets,
  LAST_STREET_YEAR,
} from "@/lib/astronomy/street-sunsets";

// 頁面開著時，看完一次會換成下一次
const UPCOMING_COUNT = 6;

/** 網址的年份；沒有或超出範圍時是下一次懸日的那一年 */
function parseYear(value: string | null, nextYear: number): number {
  const year = /^\d{4}$/.test(value ?? "") ? Number(value) : nextYear;
  return year >= FIRST_STREET_YEAR && year <= LAST_STREET_YEAR ? year : nextYear;
}

export function getPageData(now: Date, yearParam: string | null) {
  const upcoming = getUpcomingStreetSunsets(now).slice(0, UPCOMING_COUNT);
  const nextYear = Number(upcoming[0].days[0].date.slice(0, 4));
  const year = parseYear(yearParam, nextYear);
  return { now, upcoming, year, events: getStreetSunsets(year) };
}
