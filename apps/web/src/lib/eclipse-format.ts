import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type {
  Eclipse,
  LunarEclipseKind,
  SolarCityView,
  SolarEclipseKind,
} from "@/lib/astronomy/eclipse-catalog-builder";
import type { CityId } from "@/lib/cities";
import { getFormatter } from "@/lib/format-time";

export type EclipseType =
  | { type: "solar"; kind: SolarEclipseKind }
  | { type: "lunar"; kind: LunarEclipseKind };

export type EclipseVisibility = "total" | "annular" | "partial" | "all" | "part" | "faint" | "none";

/** 遮蔽比例轉為整數百分比；不到全部時最多顯示 99，避免誤認為全食 */
export function getPercent(obscuration: number): number {
  if (obscuration >= 1) {
    return 100;
  }
  return Math.min(99, Math.max(1, Math.round(obscuration * 100)));
}

/** 含年份的日期，例如 `2027年8月2日` */
export function formatFullDate(date: Date, locale: Locale, timeZone: string): string {
  return getFormatter(locale, {
    timeZone,
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

/** 全食或環食的長度；日食只有幾分鐘，差幾秒也有意義，月全食以分鐘表示 */
export function formatDuration(
  t: TFunction<"eclipses">,
  type: Eclipse["type"],
  totalSeconds: number,
): string {
  if (type === "lunar") {
    return t("answer.minutes", { minutes: Math.max(1, Math.round(totalSeconds / 60)) });
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  if (minutes === 0) {
    return t("answer.seconds", { seconds });
  }
  return t("answer.minutesSeconds", { minutes, seconds });
}

/** 日出或日落時遮得最多，表示當地食甚在地平線下；資料沒有食甚的時刻 */
export function isPeakHidden({ peak, visibleBegin, visibleEnd }: SolarCityView): boolean {
  return peak === visibleBegin || peak === visibleEnd;
}

/** 所選城市看得到的時段中最接近食甚的時刻；看不到時為全球食甚 */
export function getBestTime(eclipse: Eclipse, cityId: CityId): Date {
  const peak = Date.parse(eclipse.peak);
  if (eclipse.type === "solar") {
    return new Date(eclipse.cities[cityId]?.peak ?? peak);
  }
  const view = eclipse.cities[cityId];
  if (!view) {
    return new Date(peak);
  }
  return new Date(
    Math.min(Math.max(peak, Date.parse(view.visibleBegin)), Date.parse(view.visibleEnd)),
  );
}

/** 全食或環食階段與可見時段重疊的秒數 */
export function getFullSeconds(
  { totalBegin, totalEnd }: { totalBegin?: string; totalEnd?: string },
  { visibleBegin, visibleEnd }: { visibleBegin: string; visibleEnd: string },
): number {
  if (!totalBegin || !totalEnd) {
    return 0;
  }
  const begin = Math.max(Date.parse(totalBegin), Date.parse(visibleBegin));
  const end = Math.min(Date.parse(totalEnd), Date.parse(visibleEnd));
  return Math.max(0, (end - begin) / 1000);
}

export function getVisibility(eclipse: Eclipse, cityId: CityId): EclipseVisibility {
  if (eclipse.type === "solar") {
    return eclipse.cities[cityId]?.kind ?? "none";
  }
  const view = eclipse.cities[cityId];
  if (!view) {
    return "none";
  }
  return eclipse.kind === "penumbral" ? "faint" : view.visibility;
}
