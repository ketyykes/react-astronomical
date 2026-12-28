import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { CITIES } from "@/lib/cities";
import { type EclipseType, formatDuration, getPercent } from "@/lib/eclipse-format";
import { formatFullDate } from "@/lib/format-time";

import type { EclipseFacts, EclipseSummary } from "./eclipse-details.server";

type EclipsesT = TFunction<"eclipses">;

export function getKindName(t: EclipsesT, eclipse: EclipseType): string {
  if (eclipse.type === "solar") {
    return t(`solar.${eclipse.kind}`);
  }
  return t(`lunar.${eclipse.kind}`);
}

/** 這次食的名稱，例如 `2027年8月2日日全食`；日期為世界時，不隨所選城市改變，與網址一致 */
export function getEclipseName(t: EclipsesT, locale: Locale, eclipse: EclipseSummary): string {
  return t("detail.name", {
    date: formatFullDate(eclipse.peak, locale, "UTC"),
    kind: getKindName(t, eclipse),
  });
}

/** 經緯度的文字，例如 `北緯 25.5 度、東經 33.2 度` */
export function getPlaceName(
  t: EclipsesT,
  { latitude, longitude }: { latitude: number; longitude: number },
): string {
  const getDegrees = (value: number) => ({ degrees: Math.abs(value).toFixed(1) });
  return t("detail.place", {
    latitude: t(latitude < 0 ? "detail.south" : "detail.north", getDegrees(latitude)),
    longitude: t(longitude < 0 ? "detail.west" : "detail.east", getDegrees(longitude)),
  });
}

function getLead(t: EclipsesT, name: string, { kind }: EclipseType, facts: EclipseFacts | null) {
  if (facts?.type === "solar" && facts.durationSeconds) {
    const duration = formatDuration(t, "solar", facts.durationSeconds);
    return facts.obscuration === 1
      ? t("detail.meta.lead.solarTotal", { name, duration })
      : t("detail.meta.lead.solarAnnular", { name, duration });
  }
  if (facts?.type === "lunar") {
    if (kind === "total") {
      const duration = formatDuration(t, "lunar", facts.totalSeconds);
      return t("detail.meta.lead.lunarTotal", { name, duration });
    }
    if (kind === "partial") {
      return t("detail.meta.lead.lunarPartial", { name, percent: getPercent(facts.obscuration) });
    }
    return t("detail.meta.lead.lunarPenumbral", { name });
  }
  return t("detail.meta.lead.plain", { name });
}

/** 頁面的標題與描述，不含所選城市 */
export function getPageMeta(
  t: EclipsesT,
  locale: Locale,
  eclipse: EclipseSummary,
  facts: EclipseFacts | null,
) {
  const name = getEclipseName(t, locale, eclipse);
  let subject: "lunar" | "solarPartial" | "solarPath" = "lunar";
  if (eclipse.type === "solar") {
    subject = eclipse.kind === "partial" ? "solarPartial" : "solarPath";
  }
  return {
    name,
    title: t(`detail.meta.title.${subject}`, { name }),
    description: t(`detail.meta.description.${subject}`, {
      lead: getLead(t, name, eclipse, facts),
      count: CITIES.length,
    }),
  };
}
