import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { AuroraForecast, KpForecast } from "@/lib/aurora/aurora-forecast.server";
import type { StormScale } from "@/lib/aurora/kp-forecast.server";
import { formatDate, formatTime, getFormatter, getLocalDate } from "@/lib/format-time";

import type { LocalPeriod } from "./local-nights.server";

type AuroraText = TFunction<["aurora"]>;

/** 全球共通的資料使用的時區，語系檔的文字也要一致；各地點的夜晚則用當地時間 */
export const PAGE_TIME_ZONES: Record<Locale, string> = { "zh-TW": "Asia/Taipei", en: "UTC" };

const STORM_KP: Record<StormScale, number> = { G1: 5, G2: 6, G3: 7, G4: 8, G5: 9 };

/**
 * 顯示用的整數 Kp。來源以三分之一為單位，磁暴時依 NOAA 的等級換算：4.67（5-）已是 G1，
 * 但 8.67（9-）仍是 G4，單純四捨五入會和等級不一致
 */
export function getDisplayKp(kp: number, stormScale: StormScale | null): number {
  return stormScale ? STORM_KP[stormScale] : Math.min(Math.round(kp), 4);
}

/** 圖表用的簡短日期，例如 `12/28`、`Dec 28` */
export function formatShortDay(date: Date, locale: Locale, timeZone: string): string {
  return getFormatter(locale, {
    timeZone,
    month: locale === "en" ? "short" : "numeric",
    day: "numeric",
  }).format(date);
}

/** YYYY-MM-DD 的日期，例如 `12月28日` */
export function formatDay(day: string, locale: Locale): string {
  return formatDate(new Date(day), locale, "UTC");
}

/** 當地時間的一段，例如「18:22 到隔天 08:57」；夏末可能過了午夜才天黑，起訖都在隔天 */
export function getPeriodText(t: AuroraText, period: LocalPeriod): string {
  const { start, end, startsNextDay, endsNextDay } = period;
  if (startsNextDay) return t("nights.rangeAfterMidnight", { start, end });
  return t(endsNextDay ? "nights.rangeNextDay" : "nights.range", { start, end });
}

// 中文直接寫數字，英文寫月份的名稱
function getMonthName(month: number, locale: Locale, style: "long" | "short"): string {
  if (locale !== "en") return String(month);
  return getFormatter(locale, { timeZone: "UTC", month: style }).format(
    new Date(Date.UTC(2027, month - 1, 1)),
  );
}

/** 幾個月份，例如「2、3 月」、`February and March`；short 用在表格 */
export function formatMonths(
  t: AuroraText,
  months: number[],
  locale: Locale,
  style: "long" | "short" = "long",
): string {
  const names = months.map((month) => getMonthName(month, locale, style));
  if (locale !== "en") return t("months.month", { month: names.join("、") });
  return style === "short" ? names.join(", ") : new Intl.ListFormat(locale).format(names);
}

/** MM-DD 寫成月初、月中或月底；每一年會差一兩天，不必寫到日。short 用在表格 */
export function formatMonthPart(
  t: AuroraText,
  monthDay: string,
  locale: Locale,
  style: "long" | "short" = "long",
): string {
  const [month, day] = monthDay.split("-").map(Number);
  const values = { month: getMonthName(month, locale, style) };
  if (day <= 10) return t("months.parts.early", values);
  return t(day <= 20 ? "months.parts.mid" : "months.parts.late", values);
}

function getActivity(kp: number) {
  if (kp < 3) return "quiet";
  if (kp < 4) return "unsettled";
  return "active";
}

/** 現在的地磁活動、過去 6 小時最高的 Kp、生效中的預警，以及接下來三天最高的 Kp 與時刻 */
export function getActivityText(
  t: AuroraText,
  { current, peak }: Pick<KpForecast, "current" | "peak">,
  { nowcast, warnings }: Pick<AuroraForecast, "nowcast" | "warnings">,
  now: Date,
  locale: Locale,
): string {
  const timeZone = PAGE_TIME_ZONES[locale];
  const getValues = ({ kp, stormScale }: { kp: number; stormScale: StormScale | null }) => ({
    kp: getDisplayKp(kp, stormScale),
    scale: stormScale,
    storm: stormScale && t(`stormScales.${stormScale}`),
  });
  const sentences: string[] = [];

  // 每分鐘的推估取不到時，改用三天預報裡目前的時段
  const latest = nowcast ?? current;
  const latestValues = latest && getValues(latest);
  if (latestValues) {
    const key = latestValues.scale ? "storm" : getActivity(latestValues.kp);
    sentences.push(t(`kp.activity.${key}`, latestValues));
  }
  const recentValues = nowcast && getValues(nowcast.peak);
  if (recentValues && recentValues.kp > latestValues!.kp) {
    sentences.push(t(recentValues.scale ? "kp.recentStorm" : "kp.recent", recentValues));
  }

  // 只寫等級最高、已經生效的一則
  const warning = warnings?.find(({ from }) => from <= now);
  if (warning) {
    const values = getValues(warning);
    const until = t("kp.until", {
      date: formatDate(warning.until, locale, timeZone),
      time: formatTime(warning.until, locale, timeZone),
    });
    sentences.push(t(values.scale ? "kp.warningStorm" : "kp.warning", { ...values, until }));
  } else if (warnings === null) {
    sentences.push(t("kp.warningsMissing"));
  }

  const peakValues = peak && getValues(peak);
  if (peakValues && getActivity(peakValues.kp) === "quiet") {
    sentences.push(t("kp.peakQuiet", peakValues));
  } else if (peakValues && peakValues.kp === latestValues?.kp) {
    // 整數 Kp 與等級一一對應，相同就代表等級也相同
    sentences.push(t("kp.peakSame", peakValues));
  } else if (peak) {
    const { start, end } = peak;
    const isSameDay = getLocalDate(start, timeZone) === getLocalDate(end, timeZone);
    const when = t(isSameDay ? "kp.when" : "kp.whenNextDay", {
      date: formatDate(start, locale, timeZone),
      start: formatTime(start, locale, timeZone),
      end: formatTime(end, locale, timeZone),
    });
    sentences.push(t(peak.stormScale ? "kp.peakStorm" : "kp.peak", { ...peakValues, when }));
  }
  // 英文句子之間需要空格，中文不用
  return sentences.join(locale === "en" ? " " : "");
}
