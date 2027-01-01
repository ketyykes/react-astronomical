import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format-number";

/** 距離越遠誤差越大：10 光年內留一位小數，超過 100 光年只留兩位有效數字 */
export function formatDistance(lightYears: number, locale: Locale): string {
  if (lightYears < 100) {
    return formatNumber(lightYears, locale, lightYears < 10 ? 1 : 0);
  }
  return formatNumber(Number(lightYears.toPrecision(2)), locale);
}
