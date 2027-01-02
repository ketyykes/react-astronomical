import {
  FIRST_STREET_YEAR,
  getDefaultStreetYear,
  getStreetSunsets,
  getUpcomingStreetSunsets,
  LAST_STREET_YEAR,
} from "@/lib/astronomy/street-sunsets";

// 頁面開著時，看完一次會換成下一次
const UPCOMING_COUNT = 6;

/** 網址的年份；沒有或超出範圍時用預設的年份 */
function parseYear(value: string | null, defaultYear: number): number {
  const year = /^\d{4}$/.test(value ?? "") ? Number(value) : defaultYear;
  return year >= FIRST_STREET_YEAR && year <= LAST_STREET_YEAR ? year : defaultYear;
}

export function getPageData(now: Date, yearParam: string | null) {
  const all = getUpcomingStreetSunsets(now);
  const upcoming = all.slice(0, UPCOMING_COUNT);
  // 每條街道的下一次，由早到晚
  const nextEvents = all.filter(
    (event, index) => all.findIndex(({ street }) => street === event.street) === index,
  );
  const year = parseYear(yearParam, getDefaultStreetYear(upcoming));
  return { now, upcoming, nextEvents, year, events: getStreetSunsets(year) };
}
