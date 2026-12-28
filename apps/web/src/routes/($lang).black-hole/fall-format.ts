import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { formatLargeNumber } from "@/lib/format-number";

const STANDARD_GRAVITY = 9.80665;
const HOUR = 3600;
const DAY = 24 * HOUR;

/**
 * 取有效數字，數字大時加上單位，例如 `240 億`、`24 billion`。
 * 中文的數字與後面的單位之間要空格，但「億」等字之後不用，因此由這裡補上，語系檔不再加空格
 */
export function formatRough(value: number, locale: Locale, digits = 2): string {
  const rounded = Number(value.toPrecision(digits));
  // 英文從百萬起才改用文字單位，例如 27,000 不寫成 27 thousand
  const isLarge = rounded >= (locale === "en" ? 1e6 : 1e4);
  if (isLarge) {
    return formatLargeNumber(rounded, locale, digits);
  }
  const text = rounded.toLocaleString(locale);
  return locale === "en" ? text : `${text} `;
}

/** 頭腳的加速度差（m/s²），以地球重力表示 */
export function formatTide(t: TFunction<"black-hole">, tide: number, locale: Locale): string {
  const gravities = tide / STANDARD_GRAVITY;
  return gravities >= 1
    ? t("fall.tide.strong", { value: formatRough(gravities, locale) })
    : t("fall.tide.weak", { value: formatRough(1 / gravities, locale) });
}

export function formatDuration(
  t: TFunction<"black-hole">,
  seconds: number,
  locale: Locale,
): string {
  if (seconds < 1) {
    return t("fall.units.milliseconds", { value: formatRough(seconds * 1000, locale) });
  }
  if (seconds < HOUR) {
    return t("fall.units.seconds", { value: formatRough(seconds, locale) });
  }
  if (seconds < 2 * DAY) {
    return t("fall.units.hours", { value: formatRough(seconds / HOUR, locale) });
  }
  return t("fall.units.days", { value: formatRough(seconds / DAY, locale) });
}
