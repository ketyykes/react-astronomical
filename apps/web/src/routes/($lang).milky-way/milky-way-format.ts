import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import {
  type HiddenReason,
  type Interval,
  type MilkyWayNight,
  MOON_LIMIT,
} from "@/lib/astronomy/milky-way";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";

export type MilkyWayText = TFunction<["milky-way", "sky", "cities", "common"]>;

// 低於這個高度時說明是低空
const LOW_ALTITUDE = 20;

/** 介面用到的語系與時區 */
export interface TextContext {
  t: MilkyWayText;
  locale: Locale;
  timeZone: string;
}

/** month 只影響英文，清單用較短的寫法 */
export function formatNightDate(
  date: string,
  locale: Locale,
  month: "long" | "short" = "long",
): string {
  return formatDate(new Date(date), locale, "UTC", month);
}

/** 時段的寫法：同一天、跨過午夜，或整段都在午夜之後 */
function getWindowKind({ start, end }: Interval, date: string, timeZone: string) {
  if (getLocalDate(new Date(start), timeZone) !== date) return "early";
  return getLocalDate(new Date(end), timeZone) === date ? "sameDay" : "overnight";
}

/** 含日期的時段，午夜之後寫隔天的日期，例如「2月3日凌晨 04:33 到 05:13」 */
export function formatWindows(night: MilkyWayNight, { t, locale, timeZone }: TextContext): string {
  return night.windows
    .map((window) =>
      t(`windows.${getWindowKind(window, night.date, timeZone)}`, {
        date: formatDate(new Date(window.start), locale, timeZone),
        start: formatTime(new Date(window.start), locale, timeZone),
        end: formatTime(new Date(window.end), locale, timeZone),
      }),
    )
    .join(t("windows.separator"));
}

/** 不含日期的時段，接在這一晚的日期後面，例如「隔天凌晨 04:33 到 05:13」 */
export function formatNightWindows(
  night: MilkyWayNight,
  { t, locale, timeZone }: TextContext,
): string {
  return night.windows
    .map((window) =>
      t(`nightWindows.${getWindowKind(window, night.date, timeZone)}`, {
        start: formatTime(new Date(window.start), locale, timeZone),
        end: formatTime(new Date(window.end), locale, timeZone),
      }),
    )
    .join(t("windows.separator"));
}

/** 時、方向與高度，供句子代入；當晚有可看的時段時才有 */
export function getBestValues(night: MilkyWayNight, { t, locale, timeZone }: TextContext) {
  const { time, altitude, azimuth } = night.best!;
  const degrees = Math.round(altitude);
  return {
    time: formatTime(new Date(time), locale, timeZone),
    direction: t(`common:directions.${getDirectionKey(azimuth)}`),
    altitude: degrees,
    height: t(altitude < LOW_ALTITUDE ? "heights.low" : "heights.high", { altitude: degrees }),
  };
}

export function formatDuration(total: number, t: MilkyWayText): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours === 0) return t("duration.minutes", { minutes });
  if (minutes === 0) return t("duration.hours", { hours });
  return t("duration.both", { hours, minutes });
}

/** 月光怎麼影響這一晚；銀河中心本來就不在夠高的地方時不必說明 */
export function formatMoonNote(night: MilkyWayNight, context: TextContext): string | null {
  const { t, locale, timeZone } = context;
  const { windows, darkCore, reason, moon } = night;
  if (reason) {
    return reason === "moon" ? t("detail.moonNotes.bright") : null;
  }
  if (moon.illumination < MOON_LIMIT) {
    return t("detail.moonNotes.thin");
  }
  const format = (time: number) => formatTime(new Date(time), locale, timeZone);
  const start = windows[0].start;
  const end = windows.at(-1)!.end;
  const notes = [];
  if (!darkCore.some((interval) => interval.start === start)) {
    notes.push(t("detail.moonNotes.sets", { time: format(start) }));
  }
  if (!darkCore.some((interval) => interval.end === end)) {
    notes.push(t("detail.moonNotes.rises", { time: format(end) }));
  }
  return notes.join(locale === "en" ? " " : "") || t("detail.moonNotes.none");
}

export function formatReason(reason: HiddenReason, t: MilkyWayText): string {
  return t("detail.hidden", { reason: t(`reasons.${reason}`) });
}
