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

// 倍數、大小與速度都是小數字，兩種語言的寫法相同，直接用 toFixed。
// 公里數共用格式器：toLocaleString 每次都重新建立，一頁幾十次會占去明顯的 CPU 時間

/** 月球距離的倍數，例如 `1.1`、`97`；比月球近時多寫一位 */
export function formatLunar(km: number): string {
  const distance = km / LUNAR_DISTANCE_KM;
  if (distance < 0.95) return distance.toFixed(2);
  return distance.toFixed(distance < 10 ? 1 : 0);
}

const KM_FORMATTER = new Intl.NumberFormat("en", { maximumSignificantDigits: 3 });
const LARGE_KM_FORMATTERS = {
  "zh-TW": createLargeKmFormatter("zh-TW"),
  en: createLargeKmFormatter("en"),
};

function createLargeKmFormatter(locale: Locale) {
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    compactDisplay: "long",
    maximumSignificantDigits: 3,
  });
}

/** 三位有效數字的公里數，例如 `41.5 萬`、`415,000`、`3.21 million` */
export function formatKm(km: number, locale: Locale): string {
  if (locale === "en" && km < 1e6) return KM_FORMATTER.format(km);
  // 中文的單位緊接著數字，補上空格
  return LARGE_KM_FORMATTERS[locale].format(km).replace("萬", " 萬");
}

/** 中文的「萬」緊接著後面的字，例如 `41.5 萬公里`，不留空格 */
export function joinChineseUnit(text: string): string {
  return text.replaceAll("萬 ", "萬");
}

/** 估計的直徑範圍，例如 `10 到 22 公尺` */
export function formatDiameter(t: AsteroidT, { min, max }: Range): string {
  const isLarge = max >= 1000;
  const format = (meters: number) => {
    const rounded = roundDiameter(meters);
    return isLarge ? (rounded / 1000).toFixed(1) : String(rounded);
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
          min: formatLunar(distanceKm.min),
          max: formatLunar(distanceKm.max),
        })
      : joinChineseUnit(
          t("answer.next", {
            name,
            when,
            km: formatKm(distanceKm.nominal, locale),
            lunar: formatLunar(distanceKm.nominal),
          }),
        ),
  ];
  if (diameterMeters) {
    sentences.push(
      t("answer.size", {
        size: formatDiameter(t, diameterMeters),
        object: t(`objects.${getSizeClass(diameterMeters)}`),
      }),
    );
  }
  return sentences;
}
