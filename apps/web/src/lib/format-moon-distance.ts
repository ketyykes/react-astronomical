import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format-number";

/** 月球的距離，取到百公里 */
export function formatMoonDistance(distanceKm: number, locale: Locale): string {
  return formatNumber(Math.round(distanceKm / 100) * 100, locale);
}
