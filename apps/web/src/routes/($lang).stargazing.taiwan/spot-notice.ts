import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { SpotForecast } from "@/lib/stargazing-spots/spot-nights.server";
import type { AlertSpotId } from "@/lib/stargazing-spots/spots";

/** 出發前要知道的事，加上還沒過期的公告 */
export function getSpotNotice(
  t: TFunction<["stargazing-spots"]>,
  { spot, hasAlert }: SpotForecast,
  locale: Locale,
): string {
  const notice = t(`spots.${spot.id}.notice`);
  if (!hasAlert) return notice;
  return `${notice}${locale === "en" ? " " : ""}${t(`alerts.${spot.id as AlertSpotId}`)}`;
}
