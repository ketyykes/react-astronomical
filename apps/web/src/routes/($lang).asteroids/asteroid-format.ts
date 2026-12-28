import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import {
  type AsteroidApproach,
  getSizeClass,
  getTimePrecision,
  hasWideRange,
  LUNAR_DISTANCE_KM,
  type Range,
  roundDiameter,
} from "@/lib/asteroids/asteroid";
import { formatLargeNumber, formatNumber } from "@/lib/format-number";
import { formatDate, formatTime } from "@/lib/format-time";

type AsteroidT = TFunction<["asteroids"]>;

/** 頁面不分城市，時刻使用的時區；語系檔的文字也要一致 */
export const PAGE_TIME_ZONES: Record<Locale, string> = { "zh-TW": "Asia/Taipei", en: "UTC" };

/** 頁面上的錨點；編號可能有空格 */
export function getRowId(designation: string): string {
  return `asteroid-${designation.replaceAll(" ", "-")}`;
}

export function getMarkId(designation: string): string {
  return `chart-${designation.replaceAll(" ", "-")}`;
}

/** 月球距離的倍數，例如 `1.1`、`97`；比 0.1 倍近時多寫一位 */
export function formatLunar(km: number, locale: Locale): string {
  const distance = km / LUNAR_DISTANCE_KM;
  if (distance < 0.95) return formatNumber(distance, locale, 2);
  return formatNumber(distance, locale, distance < 10 ? 1 : 0);
}

/** 三位有效數字的公里數，例如 `41.5 萬`、`415,000`、`3.21 million` */
export function formatKm(km: number, locale: Locale): string {
  if (locale === "en" && km < 1e6) {
    return formatNumber(Number(km.toPrecision(3)), locale);
  }
  return formatLargeNumber(km, locale, 3);
}

/** 中文的「萬」緊接著後面的字，例如 `41.5 萬公里`，不留空格 */
export function joinChineseUnit(text: string): string {
  return text.replaceAll("萬 ", "萬");
}

/** 估計的直徑範圍，例如 `10 到 22 公尺` */
export function formatDiameter(t: AsteroidT, { min, max }: Range, locale: Locale): string {
  const isLarge = max >= 1000;
  const format = (meters: number) => {
    const rounded = roundDiameter(meters);
    return isLarge ? formatNumber(rounded / 1000, locale, 1) : formatNumber(rounded, locale);
  };
  return t(isLarge ? "units.kilometers" : "units.meters", { min: format(min), max: format(max) });
}

/** 開頭的「下一顆」：時刻、距離與大小 */
export function getNextAnswer(t: AsteroidT, approach: AsteroidApproach, locale: Locale): string[] {
  const { name, time, distanceKm, diameterMeters } = approach;
  const timeZone = PAGE_TIME_ZONES[locale];
  const when = t(`when.${getTimePrecision(approach)}`, {
    date: formatDate(time, locale, timeZone),
    time: formatTime(time, locale, timeZone),
  });
  const sentences = [
    hasWideRange(distanceKm)
      ? t("answer.nextWide", {
          name,
          when,
          min: formatLunar(distanceKm.min, locale),
          max: formatLunar(distanceKm.max, locale),
        })
      : joinChineseUnit(
          t("answer.next", {
            name,
            when,
            km: formatKm(distanceKm.nominal, locale),
            lunar: formatLunar(distanceKm.nominal, locale),
          }),
        ),
  ];
  if (diameterMeters) {
    sentences.push(
      t("answer.size", {
        size: formatDiameter(t, diameterMeters, locale),
        object: t(`objects.${getSizeClass(diameterMeters)}`),
      }),
    );
  }
  return sentences;
}
