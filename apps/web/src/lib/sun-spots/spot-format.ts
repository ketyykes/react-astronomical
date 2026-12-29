import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { addDays } from "@/lib/calendar-date";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatFullDate, formatTime } from "@/lib/format-time";

import type { SunSpotId } from "./sun-spots";

export type SpotText = TFunction<["sun-spots", "common"]>;

/** 地點都在台灣 */
export const TAIWAN_TIME_ZONE = "Asia/Taipei";
/** 和平坦的地平線差到這麼多分鐘，才說被擋住或站得高 */
export const NOTABLE_DELAY = 4;

export const formatSpotTime = (time: number, locale: Locale) =>
  formatTime(new Date(time), locale, TAIWAN_TIME_ZONE);

/** 地點列表或專頁的路徑；選了日期時一起帶過去 */
export function getSpotPath(date: string | null, id?: SunSpotId): string {
  const path = id ? `/sun/taiwan/${id}` : "/sun/taiwan";
  return date ? `${path}?date=${date}` : path;
}

/** 方向與度數，例如「東南方 118 度」 */
export function formatBearing(azimuth: number, t: SpotText): string {
  return t("direction", {
    direction: t(`common:directions.${getDirectionKey(azimuth)}`),
    azimuth: Math.round(azimuth),
  });
}

/** 是不是今天或明天 */
function getNearDay(date: string, today: string): "today" | "tomorrow" | null {
  if (date === today) return "today";
  return date === addDays(today, 1) ? "tomorrow" : null;
}

/** 句子裡的日子：今天、明天，或完整的日期 */
export function formatWhen(date: string, today: string, t: SpotText, locale: Locale): string {
  const day = getNearDay(date, today);
  return day
    ? t(`when.${day}`)
    : t("when.date", { date: formatFullDate(new Date(date), locale, "UTC") });
}

/** 說明裡的日子，今天與明天也寫出日期 */
export function formatWhenWithDate(
  date: string,
  today: string,
  t: SpotText,
  locale: Locale,
): string {
  const when = formatWhen(date, today, t, locale);
  if (!getNearDay(date, today)) return when.trim();
  return t("when.withDate", { when, date: formatDate(new Date(date), locale, "UTC") });
}
