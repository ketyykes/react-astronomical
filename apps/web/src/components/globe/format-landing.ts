import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format-number";
import type { LandingMission } from "@/lib/landings/landing-page.server";
import type { GeoPoint } from "@/lib/webgl/globe-view";

/** 例如「北緯 0.67°、東經 23.47°」；只有大略位置的不補小數 */
export function formatCoordinates(
  t: TFunction<"landings">,
  { latitude, longitude }: GeoPoint,
  locale: Locale,
): string {
  const formatDegrees = (value: number) =>
    formatNumber(Math.abs(value), locale, Number.isInteger(value) ? 0 : 2);

  return t("coordinates.both", {
    latitude: t(latitude < 0 ? "coordinates.south" : "coordinates.north", {
      degrees: formatDegrees(latitude),
    }),
    longitude: t(longitude < 0 ? "coordinates.west" : "coordinates.east", {
      degrees: formatDegrees(longitude),
    }),
  });
}

export function formatOutcome(
  t: TFunction<"landings">,
  { outcome, isCrewed }: LandingMission,
): string {
  // 載人任務都已經返回地球
  return t(isCrewed ? "crewedCompleted" : `outcomes.${outcome}`);
}
