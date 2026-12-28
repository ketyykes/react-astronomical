import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { formatLargeNumber } from "@/lib/format-number";

import { LIGHT_SPEED, LIGHT_YEAR, SCALE_OBJECTS } from "./cosmic-scale";

type T = TFunction<"scale">;

const KM = 1000;
const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const YEAR = 365.25 * DAY;

/**
 * 取有效數字，大的數字改用「萬」或 million。
 * 中文的數字與單位之間要空格，但「萬」等字之後不用，因此由這裡補上，語系檔不再加空格
 */
function formatValue(value: number, locale: Locale, digits: number, largeFrom?: number): string {
  const rounded = Number(value.toPrecision(digits));
  if (rounded >= (largeFrom ?? (locale === "en" ? 1e6 : 1e4))) {
    return formatLargeNumber(rounded, locale, digits);
  }
  const text = rounded.toLocaleString(locale, { maximumFractionDigits: 3 });
  return locale === "en" ? text : `${text} `;
}

/** 長度，自動選擇單位；沒有指定有效位數時，100 萬公里以下寫出完整的數字 */
export function formatLength(t: T, meters: number, locale: Locale, digits?: number): string {
  if (meters >= LIGHT_YEAR) {
    const lightYears = meters / LIGHT_YEAR;
    // 只有歐特雲不到 10 光年，它的邊界是推測的，不需要三位數
    const value = formatValue(lightYears, locale, digits ?? (lightYears < 10 ? 2 : 3));
    return t("units.lightYears", { value });
  }
  // 山的高度習慣以公尺表示
  if (meters >= (digits === undefined ? 10 : 1) * KM) {
    const kilometers = meters / KM;
    const value =
      digits === undefined && kilometers < 1e6
        ? formatValue(kilometers, locale, 6, 1e6)
        : formatValue(kilometers, locale, digits ?? 3);
    return t("units.kilometers", { value });
  }
  if (meters >= 1) {
    return t("units.meters", { value: formatValue(meters, locale, digits ?? 4) });
  }
  if (meters >= 0.01) {
    return t("units.centimeters", { value: formatValue(meters * 100, locale, digits ?? 3) });
  }
  return t("units.millimeters", { value: formatValue(meters * 1000, locale, digits ?? 3) });
}

const TIME_UNITS = [
  { key: "units.years", seconds: YEAR },
  { key: "units.days", seconds: DAY },
  { key: "units.hours", seconds: HOUR },
  { key: "units.minutes", seconds: MINUTE },
  { key: "units.seconds", seconds: 1 },
  { key: "units.milliseconds", seconds: 1e-3 },
  { key: "units.microseconds", seconds: 1e-6 },
  { key: "units.nanoseconds", seconds: 1e-9 },
] as const;

/** 光走完這段長度要多久 */
export function formatLightTime(t: T, meters: number, locale: Locale): string {
  const total = meters / LIGHT_SPEED;
  const { key, seconds } =
    TIME_UNITS.find((unit) => total >= unit.seconds) ?? TIME_UNITS[TIME_UNITS.length - 1];
  const value = total / seconds;
  return t(key, { value: formatValue(value, locale, value < 100 ? 2 : 3) });
}

/** 是前一個物體的幾倍 */
export function formatRatio(index: number, locale: Locale): string {
  const ratio = SCALE_OBJECTS[index].meters / SCALE_OBJECTS[index - 1].meters;
  return Number(ratio.toPrecision(2)).toLocaleString(locale);
}

/** 放進句子裡的名稱：中文與相鄰的英數字之間補空格，例如「和台北 101 比」 */
export function formatInlineName(name: string, locale: Locale): string {
  return locale === "en" ? name : name.replace(/^(?=[a-z\d])|(?<=[a-z\d])$/gi, " ");
}
