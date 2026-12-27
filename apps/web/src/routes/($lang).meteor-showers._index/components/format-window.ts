import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { formatDate, formatTime } from "@/lib/format-time";

/** 最佳觀賞時段的當地日期與時刻；跨過午夜時起訖各自標日期 */
export function formatWindow(
  t: TFunction<"meteors">,
  { from, to }: { from: Date; to: Date },
  locale: Locale,
  timeZone: string,
): string {
  const values = {
    fromDate: formatDate(from, locale, timeZone),
    from: formatTime(from, locale, timeZone),
    toDate: formatDate(to, locale, timeZone),
    to: formatTime(to, locale, timeZone),
  };
  if (values.fromDate === values.toDate) {
    return t("window.sameDay", values);
  }
  return t("window.overnight", values);
}

/** 月光影響的文字代碼；月亮明亮但最佳時段不受影響時，不能說成沒有月光 */
export function getMoonKey(
  interference: "none" | "mild" | "severe",
  illumination: number,
): "none" | "outsideWindow" | "mild" | "severe" {
  if (interference === "none" && illumination >= 0.5) {
    return "outsideWindow";
  }
  return interference;
}
