import type { City } from "@/lib/cities";
import { getDaysBetween, getLocalDate } from "@/lib/format-time";

import { HISTORY_EVENTS, type HistoryEvent } from "./history-events.server";

/** 某一天的大事，附上到那天滿幾年 */
export interface Anniversary extends HistoryEvent {
  years: number;
}

export interface HistoryDay {
  // YYYY-MM-DD
  date: string;
  events: Anniversary[];
}

function isLeapYear(year: number): boolean {
  return new Date(Date.UTC(year, 1, 29)).getUTCDate() === 29;
}

/** 某年某月日的大事；monthDay 是 MM-DD */
function getDay(monthDay: string, year: number): HistoryDay {
  return {
    date: `${year}-${monthDay}`,
    events: HISTORY_EVENTS.filter(({ date }) => date.slice(5) === monthDay).map((event) => ({
      ...event,
      years: year - Number(event.date.slice(0, 4)),
    })),
  };
}

/** 指定月日的大事，以及之後最近有大事的一天；monthDay 是 MM-DD，year 用來計算年數 */
export function getHistoryOn(monthDay: string, year: number) {
  // 資料依月日排列；平年沒有 2 月 29 日
  const nextInYear = HISTORY_EVENTS.map(({ date }) => date.slice(5)).find(
    (day) => day > monthDay && (day !== "02-29" || isLeapYear(year)),
  );
  const next = nextInYear
    ? getDay(nextInYear, year)
    : getDay(HISTORY_EVENTS[0].date.slice(5), year + 1);
  const today = getDay(monthDay, year);

  return { ...today, next: { ...next, days: getDaysBetween(today.date, next.date) } };
}

/** 某一天之前最近有大事的一天；date 是 YYYY-MM-DD */
export function getPreviousHistory(date: string): HistoryDay & { days: number } {
  const year = Number(date.slice(0, 4));
  const previousInYear = HISTORY_EVENTS.map((event) => event.date.slice(5))
    .filter((day) => day < date.slice(5) && (day !== "02-29" || isLeapYear(year)))
    .at(-1);
  const previous = previousInYear
    ? getDay(previousInYear, year)
    : getDay(HISTORY_EVENTS.at(-1)!.date.slice(5), year - 1);
  return { ...previous, days: getDaysBetween(previous.date, date) };
}

/** 所選城市今天的大事與下一則 */
export function getTodaysHistory(now: Date, city: City) {
  const today = getLocalDate(now, city.timeZone);
  return getHistoryOn(today.slice(5), Number(today.slice(0, 4)));
}
