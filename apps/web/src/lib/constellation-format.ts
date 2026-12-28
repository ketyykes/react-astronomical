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

/**
 * 看不到或看不完整時，中心最高的仰角怎麼寫；永遠在地平線下時為 null。
 * 接近界線的不取整數：9.7 度寫成「約 10 度」會像是看得到，0.4 度寫成「約 0 度」會像是在地平線下
 */
export function getPeakHeight(altitude: number) {
  if (altitude < 0) {
    return null;
  }
  if (altitude < 1) {
    return { key: "under", degrees: 1 } as const;
  }
  if (altitude >= 9.5) {
    return { key: "under", degrees: 10 } as const;
  }
  return { key: "about", degrees: Math.round(altitude) } as const;
}
