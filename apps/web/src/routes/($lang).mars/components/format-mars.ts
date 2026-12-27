import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { formatNumber, KM_PER_MILE } from "@/lib/format-number";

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
