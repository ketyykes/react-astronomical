import type { Locale } from "@/i18n/config";

const DAY = 86_400_000;

const formatters = new Map<string, Intl.DateTimeFormat>();

/** 取得日期格式器；建立格式器很耗 CPU，相同語系與選項共用同一個 */
export function getFormatter(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = JSON.stringify([locale, options]);
  let formatter = formatters.get(key);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

/** 城市當地時刻，例如 `20:05`；午夜為 `00:00` */
export function formatTime(date: Date, locale: Locale, timeZone: string): string {
  return getFormatter(locale, {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

/** 城市當地日期，例如 `12月28日`；month 只影響英文（`December 28` 或 `Dec 28`） */
export function formatDate(
  date: Date,
  locale: Locale,
  timeZone: string,
  month: "long" | "short" = "long",
): string {
  return getFormatter(locale, { timeZone, month, day: "numeric" }).format(date);
}

/** 年月，例如 `2027年1月`；month 只影響英文（`January 2027` 或 `Jan 2027`） */
export function formatMonth(
  date: Date,
  locale: Locale,
  timeZone: string,
  month: "long" | "short" = "long",
): string {
  return getFormatter(locale, { timeZone, year: "numeric", month }).format(date);
}

/** 含年份的日期，例如 `2027年8月2日` */
export function formatFullDate(date: Date, locale: Locale, timeZone: string): string {
  return getFormatter(locale, {
    timeZone,
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

/** 城市當地日期，格式為 YYYY-MM-DD，可直接比較先後 */
export function getLocalDate(date: Date, timeZone: string): string {
  return getFormatter("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** 兩個當地日期相差的天數 */
export function getDaysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / DAY;
}
