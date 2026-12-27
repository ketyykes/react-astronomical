import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import {
  DESTINATIONS,
  type DilationParams,
  getGravityFactor,
  getLorentzFactor,
  getTrip,
} from "@/lib/physics/time-dilation";

const DAYS_PER_YEAR = 365.25;
const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
// 超過這個數字改用「萬」或 million
const LARGE_NUMBER = 1e6;

type T = TFunction<"time-dilation">;

export interface DilationResult {
  /** 你的時鐘走 1 秒時，對照的時鐘走幾秒 */
  factor: number;
  /** 對照的時鐘（地球或遠方）經過的時間 */
  reference: string;
  /** 你經過的時間 */
  traveler: string;
  answer: string;
}

/** 100 以下到小數一位，以上取三位有效數字；count 供英文判斷單複數 */
function formatQuantity(value: number, locale: Locale): { count: number; value: string } {
  const count = value < 100 ? Number(value.toFixed(1)) : Number(value.toPrecision(3));
  return { count, value: count.toLocaleString(locale) };
}

/** 例如 `278 萬`、`2.78 million` */
function formatLargeNumber(value: number, locale: Locale): string {
  return (
    value
      .toLocaleString(locale, {
        notation: "compact",
        compactDisplay: "long",
        maximumSignificantDigits: 3,
      })
      // 中文的單位緊接著數字，補上空格
      .replace(/(\d)(?=[^\d.,\s])/, "$1 ")
  );
}

export function formatLightYears(t: T, lightYears: number, locale: Locale): string {
  if (lightYears >= LARGE_NUMBER) {
    return t("units.lightYearsLarge", { value: formatLargeNumber(lightYears, locale) });
  }
  // 只有比鄰星不到 10 光年，取兩位小數才和內文的 4.25 一致
  const value =
    lightYears < 10
      ? lightYears.toLocaleString(locale, { maximumFractionDigits: 2 })
      : formatQuantity(lightYears, locale).value;
  return t("units.lightYears", { value });
}

function formatYears(t: T, years: number, locale: Locale): string {
  if (years === Infinity) {
    return t("calculator.never");
  }
  if (years < 1) {
    return t("units.days", formatQuantity(years * DAYS_PER_YEAR, locale));
  }
  if (years < LARGE_NUMBER) {
    return t("units.years", formatQuantity(years, locale));
  }
  return t("units.yearsLarge", { value: formatLargeNumber(years, locale) });
}

/** 依長短取最大的兩個單位，例如 `1 小時 44 分`、`4 天 4 小時` */
function formatSeconds(t: T, totalSeconds: number, locale: Locale): string {
  let smallest = MINUTE;
  if (totalSeconds >= DAY) {
    smallest = HOUR;
  } else if (totalSeconds > HOUR && totalSeconds < HOUR + MINUTE) {
    // 只多出幾秒時，寫到分鐘會看不出差別
    smallest = 1;
  }
  const rounded = Math.round(totalSeconds / smallest) * smallest;
  const parts = [
    { key: "units.days", count: Math.floor(rounded / DAY) },
    { key: "units.hours", count: Math.floor(rounded / HOUR) % 24 },
    { key: "units.minutes", count: Math.floor(rounded / MINUTE) % 60 },
    { key: "units.seconds", count: rounded % 60 },
  ] as const;

  return parts
    .filter(({ count }) => count > 0)
    .map(({ key, count }) => t(key, { count, value: count.toLocaleString(locale) }))
    .join(" ");
}

/** beta 最多到小數 8 位，換成百分比後是 6 位 */
export function formatSpeed(beta: number, locale: Locale): string {
  return beta.toLocaleString(locale, { style: "percent", maximumFractionDigits: 6 });
}

export function formatRadius(radius: number, locale: Locale): string {
  return radius.toLocaleString(locale, { maximumFractionDigits: 6 });
}

/** 至少三位有效數字；非常接近 1 倍時多取一位才看得出差別 */
export function formatFactor(factor: number, locale: Locale): string {
  if (factor === 1) {
    return "1";
  }
  let digits = 0;
  if (factor < 1.1) {
    digits = 3;
  } else if (factor < 10) {
    digits = 2;
  } else if (factor < 100) {
    digits = 1;
  }
  return factor.toLocaleString(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function getDilationResult(
  t: T,
  { mode, beta, trip, radius }: DilationParams,
  locale: Locale,
): DilationResult {
  if (mode === "gravity") {
    const factor = getGravityFactor(radius);
    const reference = formatSeconds(t, HOUR * factor, locale);
    return {
      factor,
      reference,
      traveler: formatSeconds(t, HOUR, locale),
      answer: t("answer.gravity", { radius: formatRadius(radius, locale), reference }),
    };
  }

  const { lightYears } = DESTINATIONS.find(({ id }) => id === trip)!;
  const { earthYears, travelerYears } = getTrip(lightYears, beta);
  const reference = formatYears(t, earthYears, locale);
  const traveler = formatYears(t, travelerYears, locale);
  const values = {
    speed: formatSpeed(beta, locale),
    destination: t(`destinations.${trip}.route`),
    reference,
    traveler,
  };
  let answer = t("answer.speed", values);
  if (beta === 0) {
    answer = t("answer.still");
  } else if (reference === traveler) {
    answer = t("answer.slow", values);
  }
  return { factor: getLorentzFactor(beta), reference, traveler, answer };
}
