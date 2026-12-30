import type { Locale } from "@/i18n/config";
import { isSelectableDate } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import { HISTORY_EVENTS, type HistoryEvent } from "@/lib/history/history-events.server";
import { type Anniversary, getHistoryOn, getPreviousHistory } from "@/lib/history/history.server";

/** 只留下目前語系的文字 */
function toListItem({ id, date, source, path, text }: HistoryEvent, locale: Locale) {
  return { id, date, source, path, ...text[locale] };
}

function toAnswerItem({ id, date, years, text }: Anniversary, locale: Locale) {
  return { id, year: Number(date.slice(0, 4)), years, ...text[locale] };
}

export type HistoryListItem = ReturnType<typeof toListItem>;
export type HistoryAnswerItem = ReturnType<typeof toAnswerItem>;

/** 太空史頁需要的資料：選的那一天（預設今天），或前後最近的一則，以及整年的大事（JSON，元素是 HistoryListItem） */
export function getHistoryPage(now: Date, city: City, locale: Locale, param: string | null = null) {
  const today = getLocalDate(now, city.timeZone);
  const selected = param !== null && isSelectableDate(param) ? param : today;
  const { date, events, next } = getHistoryOn(selected.slice(5), Number(selected.slice(0, 4)));
  const previous = getPreviousHistory(date);

  return {
    today,
    date,
    events: events.map((event) => toAnswerItem(event, locale)),
    next: { ...next, events: next.events.map((event) => toAnswerItem(event, locale)) },
    previous: { ...previous, events: previous.events.map((event) => toAnswerItem(event, locale)) },
    // 先轉成字串：框架會替物件裡的每個值編號，一百多則會讓網頁多 3 KB
    list: JSON.stringify(HISTORY_EVENTS.map((event) => toListItem(event, locale))),
  };
}
