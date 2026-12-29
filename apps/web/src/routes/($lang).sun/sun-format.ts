import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { getDirectionKey } from "@/lib/direction";
import { formatTime, getLocalDate } from "@/lib/format-time";

export type SunText = TFunction<["sun", "cities", "common"]>;

const MINUTE = 60_000;

/** 時刻；過了午夜才發生時寫出是隔天 */
export function formatMoment(
  time: number,
  date: string,
  { t, locale, timeZone }: { t: SunText; locale: Locale; timeZone: string },
): string {
  const moment = new Date(time);
  const text = formatTime(moment, locale, timeZone);
  return getLocalDate(moment, timeZone) === date ? text : t("nextDay", { time: text });
}

/** 時與分，例如「10 小時 36 分」 */
export function formatDuration(milliseconds: number, t: SunText): string {
  const total = Math.round(milliseconds / MINUTE);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return t("duration.minutes", { minutes });
  if (minutes === 0) return t("duration.hours", { hours });
  return t("duration.both", { hours, minutes });
}

/** 分與秒，例如「1 分 24 秒」 */
export function formatDifference(milliseconds: number, t: SunText): string {
  const total = Math.round(Math.abs(milliseconds) / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes === 0) return t("difference.seconds", { seconds });
  if (seconds === 0) return t("difference.minutes", { minutes });
  return t("difference.both", { minutes, seconds });
}

export function formatDirection(azimuth: number, t: SunText): string {
  return t(`common:directions.${getDirectionKey(azimuth)}`);
}
