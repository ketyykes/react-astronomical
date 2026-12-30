import type { Locale } from "@/i18n/config";

const MINUTE = 60_000;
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

/**
 * 把時刻（毫秒）四捨五入到分，與天文年曆的慣例相同；秒數會隨大氣折射改變，沒有意義。
 * 要在格式化之前處理，否則 23:59:40 會寫成前一天的 00:00
 */
export function roundToMinute(time: number): number {
  return Math.round(time / MINUTE) * MINUTE;
}

/** 換成整分的時刻，用來顯示；要算長度時用原本的時刻 */
export function toWholeMinute(time: string | number | Date): Date {
  return new Date(roundToMinute(new Date(time).getTime()));
}

/** 該時刻在指定時區的時鐘讀數，以 UTC 毫秒表示，方便計算 */
export function getWallClock(time: number, timeZone: string): number {
  const parts = getFormatter("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(time);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  return Date.UTC(
    read("year"),
    read("month") - 1,
    read("day"),
    read("hour"),
    read("minute"),
    read("second"),
  );
}

/** 以指定時區的當地時間加上時差表示，例如 `2026-12-28T18:06:51+09:00` */
export function toLocalIso(date: Date, timeZone: string): string {
  // 早年的地方平時有秒數，ISO 8601 的時差只到分鐘，因此取整後再推回當地時間
  const offset = Math.round((getWallClock(date.getTime(), timeZone) - date.getTime()) / 60_000);
  const local = new Date(date.getTime() + offset * 60_000).toISOString().slice(0, 19);
  const sign = offset < 0 ? "-" : "+";
  const hours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0");
  const minutes = String(Math.abs(offset) % 60).padStart(2, "0");
  return `${local}${sign}${hours}:${minutes}`;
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
