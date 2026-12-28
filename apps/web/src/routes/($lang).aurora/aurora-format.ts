import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { KpForecast } from "@/lib/aurora/aurora-forecast.server";
import type { KpPeriod } from "@/lib/aurora/kp-forecast.server";
import { formatDate, formatTime, getFormatter, getLocalDate } from "@/lib/format-time";

/** 全球共通的資料使用的時區，語系檔的文字也要一致；各地點的夜晚則用當地時間 */
export const PAGE_TIME_ZONES: Record<Locale, string> = { "zh-TW": "Asia/Taipei", en: "UTC" };

/**
 * Kp 一律四捨五入成整數。來源的數值以三分之一為單位，4.67 在 NOAA 的分級已算 Kp 5（G1），
 * 直接顯示小數會和「5 以上是磁暴」不一致
 */
export function roundKp(kp: number): number {
  return Math.round(kp);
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

function getActivity(kp: number) {
  if (kp < 3) return "quiet";
  if (kp < 4) return "unsettled";
  return "active";
}

/** 開頭的答案：目前的地磁活動，以及接下來三天最高的 Kp 與時刻 */
export function getKpAnswer(
  t: TFunction<["aurora"]>,
  { current, peak }: Pick<KpForecast, "current" | "peak">,
  locale: Locale,
): string {
  const getValues = ({ kp, stormScale }: KpPeriod) => ({
    kp: roundKp(kp),
    scale: stormScale,
    storm: stormScale && t(`stormScales.${stormScale}`),
  });
  const sentences: string[] = [];

  if (current) {
    const key = current.stormScale ? "storm" : getActivity(roundKp(current.kp));
    sentences.push(t(`answer.now.${key}`, getValues(current)));
  }
  if (peak && getActivity(roundKp(peak.kp)) === "quiet") {
    sentences.push(t("answer.peakQuiet", getValues(peak)));
  } else if (peak && current && roundKp(peak.kp) === roundKp(current.kp)) {
    sentences.push(t("answer.peakSame", getValues(peak)));
  } else if (peak) {
    const timeZone = PAGE_TIME_ZONES[locale];
    const { start, end } = peak;
    const isSameDay = getLocalDate(start, timeZone) === getLocalDate(end, timeZone);
    const when = t(isSameDay ? "answer.when" : "answer.whenNextDay", {
      date: formatDate(start, locale, timeZone),
      start: formatTime(start, locale, timeZone),
      end: formatTime(end, locale, timeZone),
    });
    sentences.push(
      t(peak.stormScale ? "answer.peakStorm" : "answer.peak", { ...getValues(peak), when }),
    );
  }
  // 英文句子之間需要空格，中文不用
  return sentences.join(locale === "en" ? " " : "");
}
