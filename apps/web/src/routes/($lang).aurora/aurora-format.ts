import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { KpForecast } from "@/lib/aurora/aurora-forecast.server";
import type { KpPeriod, StormScale } from "@/lib/aurora/kp-forecast.server";
import { formatDate, formatTime, getFormatter, getLocalDate } from "@/lib/format-time";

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
    kp: getDisplayKp(kp, stormScale),
    scale: stormScale,
    storm: stormScale && t(`stormScales.${stormScale}`),
  });
  const sentences: string[] = [];
  const currentValues = current && getValues(current);
  const peakValues = peak && getValues(peak);

  if (currentValues) {
    const key = currentValues.scale ? "storm" : getActivity(currentValues.kp);
    sentences.push(t(`answer.now.${key}`, currentValues));
  }
  if (peakValues && getActivity(peakValues.kp) === "quiet") {
    sentences.push(t("answer.peakQuiet", peakValues));
  } else if (peakValues && peakValues.kp === currentValues?.kp) {
    // 整數 Kp 與等級一一對應，相同就代表等級也相同
    sentences.push(t("answer.peakSame", peakValues));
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
      t(peak.stormScale ? "answer.peakStorm" : "answer.peak", { ...peakValues, when }),
    );
  }
  // 英文句子之間需要空格，中文不用
  return sentences.join(locale === "en" ? " " : "");
}
