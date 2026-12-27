import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { getFormatter } from "@/lib/format-time";

const KM_PER_MILE = 1.609344;

export function formatNumber(value: number, locale: Locale, fractionDigits = 0): string {
  // 加 0 避免四捨五入後出現 -0；負號使用減號字元才會與數字等寬
  const rounded = Number(value.toFixed(fractionDigits)) + 0;
  return rounded
    .toLocaleString(locale, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    })
    .replace("-", "\u2212");
}

/** 中文以億公里、英文以百萬公里表示；mars.ts 的各語系文字只取用其中一個 */
export function getDistanceValues(km: number, locale: Locale) {
  return {
    hundredMillionKm: formatNumber(km / 1e8, locale, 2),
    millionKm: formatNumber(km / 1e6, locale),
  };
}

export function formatDistance(t: TFunction<"mars">, km: number, locale: Locale): string {
  return t("units.distance", getDistanceValues(km, locale));
}

export function formatMillionMiles(km: number, locale: Locale): string {
  return formatNumber(km / KM_PER_MILE / 1e6, locale);
}

export function formatLightTime(t: TFunction<"mars">, totalSeconds: number): string {
  const seconds = Math.round(totalSeconds);
  return t("units.lightTime", { minutes: Math.floor(seconds / 60), seconds: seconds % 60 });
}

/** 只到年月，例如 `2029年1月` */
export function formatMonth(date: Date, locale: Locale): string {
  return getFormatter(locale, { timeZone: "UTC", year: "numeric", month: "long" }).format(date);
}
