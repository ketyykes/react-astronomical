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

/** 取有效數字並加上文字單位，例如 `278 萬`、`2.78 million` */
export function formatLargeNumber(value: number, locale: Locale, digits: number): string {
  return (
    value
      .toLocaleString(locale, {
        notation: "compact",
        compactDisplay: "long",
        maximumSignificantDigits: digits,
      })
      // 中文的單位緊接著數字，補上空格
      .replace(/(\d)(?=[^\d.,\s])/, "$1 ")
  );
}
