import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { MoonNight } from "@/lib/astronomy/moon.server";
import { addDays } from "@/lib/calendar-date";
import { formatDate, formatTime, getLocalDate } from "@/lib/format-time";

export type MoonText = TFunction<["moon", "sky", "cities"]>;

/** 月相的名稱；朔弦望當天直接寫，前後約半天寫接近 */
export function getPhaseText(t: MoonText, { phase, quarter }: MoonNight): string {
  if (quarter) return t(`sky:moonPhases.${quarter.name}`);
  const name = t(`sky:moonPhases.${phase}`);
  const isNearQuarter = ["new", "firstQuarter", "full", "lastQuarter"].includes(phase);
  return isNearQuarter ? t("answer.near", { phase: name }) : name;
}

/** 時刻；不在 date 這一天時寫出隔天或日期 */
export function formatMoment(
  time: Date,
  date: string,
  { t, locale, timeZone }: { t: MoonText; locale: Locale; timeZone: string },
): string {
  const text = formatTime(time, locale, timeZone);
  const day = getLocalDate(time, timeZone);
  if (day === date) return text;
  if (day === addDays(date, 1)) return t("answer.nextDay", { time: text });
  return t("answer.onDate", { date: formatDate(time, locale, timeZone), time: text });
}
