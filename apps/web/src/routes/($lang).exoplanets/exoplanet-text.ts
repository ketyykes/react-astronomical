import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { type Exoplanet, getStarName } from "@/lib/exoplanets/exoplanets";
import { formatNumber } from "@/lib/format-number";
import resources from "@/locales";

const DAYS_PER_YEAR = 365.25;
// 一年短於兩天時用小時，長於兩年時用地球的年
const MAX_HOURS_DAYS = 2;
const MAX_DAYS = 2 * DAYS_PER_YEAR;
const ARCHIVE_KEPLER = "Kepler-";

/** 常見的恆星用各語系的名稱，其他保留資料庫的寫法，例如 Proxima Cen b → 比鄰星 b */
export function getDisplayName(name: string, locale: Locale): string {
  const { stars, kepler } = resources[locale].exoplanets;
  const star = getStarName(name);
  const localizedStar = (stars as Record<string, string | undefined>)[star];
  if (localizedStar) {
    return localizedStar + name.slice(star.length);
  }
  return name.startsWith(ARCHIVE_KEPLER) ? kepler + name.slice(ARCHIVE_KEPLER.length) : name;
}

/** 有效數字，預設三位；1 顯示成 1.0，才不會像是剛好相等 */
export function formatValue(value: number, locale: Locale, digits = 3): string {
  const rounded = Number(value.toPrecision(digits));
  if (rounded < 10 && Number.isInteger(rounded)) {
    return formatNumber(rounded, locale, 1);
  }
  return rounded.toLocaleString(locale, { maximumSignificantDigits: digits });
}

/** 大小的倍數；推估的只留兩位有效數字 */
export function formatRadiusValue(radius: number, isEstimated: boolean, locale: Locale): string {
  return formatValue(radius, locale, isEstimated ? 2 : 3);
}

/** 大小；推估的前面加上「約」 */
export function formatRadius(
  t: TFunction<"exoplanets">,
  { radius, isRadiusEstimated }: Exoplanet,
  locale: Locale,
): string {
  if (radius === null) {
    return t("noData");
  }
  const value = formatRadiusValue(radius, isRadiusEstimated, locale);
  return isRadiusEstimated ? t("table.estimated", { value }) : value;
}

/** 行星繞恆星一圈的時間 */
export function formatYearLength(t: TFunction<"exoplanets">, days: number, locale: Locale) {
  if (days < MAX_HOURS_DAYS) {
    return t("standing.hours", { value: formatValue(days * 24, locale) });
  }
  if (days < MAX_DAYS) {
    return t("standing.days", { value: formatValue(days, locale) });
  }
  return t("standing.years", { value: formatValue(days / DAYS_PER_YEAR, locale) });
}
