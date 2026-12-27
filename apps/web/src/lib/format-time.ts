import type { Locale } from "@/i18n/config";

/** 城市當地時刻，例如 `20:05`；午夜為 `00:00` */
export function formatTime(date: Date, locale: Locale, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, {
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
  return new Intl.DateTimeFormat(locale, { timeZone, month, day: "numeric" }).format(date);
}
