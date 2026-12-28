import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { KM_PER_AU } from "@/lib/astronomy/constants";
import type { PlanetPosition } from "@/lib/astronomy/solar-system";
import { formatNumber } from "@/lib/format-number";
import { formatFullDate } from "@/lib/format-time";

import { getNoon } from "./solar-system-date";

const KM_PER_BILLION = 1e9;

/** 中文以億公里、英文以百萬公里表示，距離大時英文改用十億公里；各語系的文字只取用其中一個 */
export function getDistanceValues(au: number, locale: Locale) {
  const km = au * KM_PER_AU;
  return {
    hundredMillionKm: formatNumber(km / 1e8, locale, 2),
    millionKm: formatNumber(km / 1e6, locale),
    billionKm: formatNumber(km / KM_PER_BILLION, locale, 2),
  };
}

function formatDistance(t: TFunction<"solar-system">, au: number, locale: Locale): string {
  const key = au * KM_PER_AU < KM_PER_BILLION ? "units.distance" : "units.distanceLarge";
  return t(key, getDistanceValues(au, locale));
}

/** 一小時以上只寫到分 */
export function formatLightTime(t: TFunction<"solar-system">, totalSeconds: number): string {
  const seconds = Math.round(totalSeconds);
  if (seconds < 3600) {
    return t("units.minutes", { minutes: Math.floor(seconds / 60), seconds: seconds % 60 });
  }
  const minutes = Math.round(totalSeconds / 60);
  return t("units.hours", { hours: Math.floor(minutes / 60), minutes: minutes % 60 });
}

/** 離地球最近與最遠的行星 */
export function getExtremes(positions: PlanetPosition[]) {
  const others = positions
    .filter(({ id }) => id !== "earth")
    .sort((a, b) => a.earthDistanceAu - b.earthDistanceAu);
  return { nearest: others[0], farthest: others[others.length - 1] };
}

/** 開頭的一句話，可單獨引用 */
export function getAnswer(
  t: TFunction<"solar-system">,
  day: number,
  positions: PlanetPosition[],
  locale: Locale,
): string {
  const { nearest, farthest } = getExtremes(positions);
  return t("answer", {
    date: formatFullDate(getNoon(day), locale, "UTC"),
    nearest: t(`names.${nearest.id}`),
    nearestDistance: formatDistance(t, nearest.earthDistanceAu, locale),
    farthest: t(`names.${farthest.id}`),
    farthestDistance: formatDistance(t, farthest.earthDistanceAu, locale),
  });
}
