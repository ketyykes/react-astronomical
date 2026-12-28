import type { Locale } from "@/i18n/config";
import { getFormatter } from "@/lib/format-time";

/** 仰角高於此值（度）時方位已難以分辨，改說在頭頂 */
export const OVERHEAD_ALTITUDE = 80;

/** 是否正經過正北或正南，也就是最高點；方位角容許約半度的計算誤差 */
export function isCrossingMeridian(azimuth: number): boolean {
  return Math.abs(Math.sin((azimuth * Math.PI) / 180)) < 0.01;
}

/** 月份名稱，例如 `1月`、`January` */
export function formatMonthName(month: number, locale: Locale): string {
  return getFormatter(locale, { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2001, month - 1, 15)),
  );
}
