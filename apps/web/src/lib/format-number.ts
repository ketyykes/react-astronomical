import type { Locale } from "@/i18n/config";

export const KM_PER_MILE = 1.609344;

/** 固定小數位數的數字，例如 `1,234.5` */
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
