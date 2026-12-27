import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { KM_PER_AU } from "@/lib/astronomy/probes";

const KM_PER_MILE = 1.609344;

export function formatNumber(value: number, locale: Locale, fractionDigits = 0): string {
  return value.toLocaleString(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

/** 中文以億公里、英文以十億公里表示 */
export function formatDistance(t: TFunction<"probes">, km: number, locale: Locale): string {
  return t("units.distance", {
    hundredMillionKm: formatNumber(km / 1e8, locale, 1),
    billionKm: formatNumber(km / 1e9, locale, 2),
  });
}

export function formatBillionMiles(km: number, locale: Locale): string {
  return formatNumber(km / KM_PER_MILE / 1e9, locale, 2);
}

export function formatAu(t: TFunction<"probes">, km: number, locale: Locale): string {
  return t("units.au", { au: formatNumber(km / KM_PER_AU, locale, 1) });
}

/** 光行時間取整到分鐘；trips 為 2 時是來回，與單程的數字保持兩倍關係 */
export function formatLightTime(t: TFunction<"probes">, seconds: number, trips = 1): string {
  const minutes = Math.round(seconds / 60) * trips;
  return t("units.lightTime", { hours: Math.floor(minutes / 60), minutes: minutes % 60 });
}
