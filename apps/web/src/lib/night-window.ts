import type { Locale } from "@/i18n/config";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";

/** 時段的寫法：同一天、跨過午夜，或整段都在午夜之後 */
export type NightWindowKind = "sameDay" | "overnight" | "early";

/**
 * 一晚裡某個時段的寫法與數值，date 是入夜當天的當地日期。
 * 搭配 sky.windows（含日期）或 sky.nightWindows（接在這一晚的日期後面），
 * 例如「2月3日凌晨 04:33 到 05:13」、「隔天凌晨 04:33 到 05:13」
 */
export function getNightWindow(
  { start, end }: { start: Date; end: Date },
  date: string,
  locale: Locale,
  timeZone: string,
) {
  return {
    kind: getKind(start, end, date, timeZone),
    values: {
      date: formatDate(start, locale, timeZone),
      start: formatTime(start, locale, timeZone),
      end: formatTime(end, locale, timeZone),
    },
  };
}

function getKind(start: Date, end: Date, date: string, timeZone: string): NightWindowKind {
  if (getLocalDate(start, timeZone) !== date) return "early";
  return getLocalDate(end, timeZone) === date ? "sameDay" : "overnight";
}
