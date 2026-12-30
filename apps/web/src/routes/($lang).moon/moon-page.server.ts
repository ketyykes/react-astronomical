import { getMoonNeighbors } from "@/lib/astronomy/moon-neighbors.server";
import { FIRST_MOON_YEAR, LAST_MOON_YEAR } from "@/lib/astronomy/moon-years";
import {
  createDayStart,
  getMoonMonth,
  getMoonNight,
  getMoonNow,
  getTonightDate,
  getUpcomingQuarters,
  resolveMonth,
} from "@/lib/astronomy/moon.server";
import { toLocalMoment } from "@/lib/astronomy/sky-time";
import { isSelectableDate } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

const UPCOMING_QUARTERS = 8;

/** 月曆所在的年份與下一年；只有一段年份有整年滿月的頁面，超出時用最接近的 */
function getYears(month: string): number[] {
  const year = Math.min(Math.max(Number(month.slice(0, 4)), FIRST_MOON_YEAR), LAST_MOON_YEAR);
  return [year, year + 1].filter((value) => value <= LAST_MOON_YEAR);
}

/** 月相頁的內容；日期、月份與城市取自網址參數，沒有或無效時是今晚、那個日期的月份與預設城市 */
export function getMoonPage(now: Date, params: URLSearchParams) {
  const city = resolveCity(params.get("city"));
  const tonight = getTonightDate(now, city);
  const param = params.get("date");
  const date = param !== null && isSelectableDate(param) ? param : tonight;
  const isTonight = date === tonight;
  const from = isTonight ? now : new Date(createDayStart(city)(date));
  const night = getMoonNight(date, city);
  const month = resolveMonth(params.get("month")) ?? date.slice(0, 7);

  return {
    city,
    now,
    today: getLocalDate(now, city.timeZone),
    tonight,
    night,
    // 整晚看不到月亮時為 null
    neighbors:
      night.visibility.kind === "none"
        ? null
        : getMoonNeighbors(date, city).map((neighbor) => ({
            ...neighbor,
            moment: toLocalMoment(neighbor.time.getTime(), city.timeZone),
          })),
    // 看的不是今晚時為 null
    current: isTonight ? getMoonNow(now, city) : null,
    // 今晚或選的那一天以後的下一次滿月與新月
    nextQuarters: getUpcomingQuarters(from, 4).filter(
      ({ name }) => name === "full" || name === "new",
    ),
    quarters: getUpcomingQuarters(now, UPCOMING_QUARTERS),
    calendar: getMoonMonth(month, city),
    years: getYears(month),
  };
}

export type MoonPage = ReturnType<typeof getMoonPage>;
