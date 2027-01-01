import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { IssPass, IssPassPoint } from "@/lib/astronomy/iss-passes.server";
import type { StationId } from "@/lib/astronomy/station";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime, getDaysBetween, getLocalDate } from "@/lib/format-time";

const MINUTE = 60_000;
// 最高點與起點或終點相隔不到這個時間，就當成同一點來描述
const SAME_POINT_MS = 15_000;

type IssText = TFunction<["iss", "common", "cities"]>;

/** 過境持續的分鐘數，四捨五入；不到 1 分鐘時為 0 */
export function getPassMinutes({ start, end }: IssPass): number {
  const duration = end.time.getTime() - start.time.getTime();
  return duration < MINUTE ? 0 : Math.round(duration / MINUTE);
}

function getDayPart(time: Date, timeZone: string) {
  const hour = Number(formatTime(time, "en", timeZone).slice(0, 2));
  if (hour < 4) return "lateNight";
  if (hour < 12) return "morning";
  if (hour < 19) return "evening";
  return "night";
}

function isSamePoint(a: IssPassPoint, b: IssPassPoint): boolean {
  return Math.abs(a.time.getTime() - b.time.getTime()) < SAME_POINT_MS;
}

/** 過境開始的日期與時刻，近兩天寫成今天、明天 */
function getWhen(t: IssText, { start }: IssPass, now: Date, { timeZone }: City, locale: Locale) {
  const days = getDaysBetween(getLocalDate(now, timeZone), getLocalDate(start.time, timeZone));
  let day: "today" | "tomorrow" | "later" = "later";
  if (days === 0) {
    day = "today";
  } else if (days === 1) {
    day = "tomorrow";
  }
  return t(`when.${day}.${getDayPart(start.time, timeZone)}`, {
    date: formatDate(start.time, locale, timeZone),
    time: formatTime(start.time, locale, timeZone),
  });
}

/** 升得最高的一次；一樣高時取較早的 */
export function getHighestPass(passes: IssPass[]): IssPass {
  return passes.reduce((a, b) => (b.peak.altitude > a.peak.altitude ? b : a));
}

/** 說出這 7 天升得最高的一次；看起來不比下一次高時為 null */
export function getHighestAnswer(
  t: IssText,
  { passes, now, city, locale }: { passes: IssPass[]; now: Date; city: City; locale: Locale },
): string | null {
  const highest = getHighestPass(passes);
  const altitude = Math.round(highest.peak.altitude);
  if (altitude === Math.round(passes[0].peak.altitude)) {
    return null;
  }
  return t("answer.highest", { when: getWhen(t, highest, now, city, locale), altitude });
}

/**
 * 一次過境的說明：什麼時候開始、持續多久，以及從哪裡出現、最高多高、在哪裡消失。
 * isSelected 代表這是訪客選的過境，不是下一次
 */
export function getPassAnswer(
  t: IssText,
  {
    station,
    pass,
    now,
    city,
    locale,
    isSelected = false,
  }: {
    station: StationId;
    pass: IssPass;
    now: Date;
    city: City;
    locale: Locale;
    isSelected?: boolean;
  },
): string {
  const { start, startReason, peak, end, endReason } = pass;
  const { timeZone } = city;
  const isInProgress = start.time <= now;

  const getPointValues = ({ time, altitude, azimuth }: IssPassPoint) => ({
    time: formatTime(time, locale, timeZone),
    direction: t(`common:directions.${getDirectionKey(azimuth)}`),
    altitude: Math.round(altitude),
  });

  // 最高點是看得見期間的最高點，中途進出影子時常與起點或終點相同，不能一律寫成升到最高再落下
  let shape: "peakBetween" | "peakAtStart" | "peakAtStartInProgress" | "peakAtEnd" = "peakBetween";
  if (isSamePoint(peak, start)) {
    shape = isInProgress ? "peakAtStartInProgress" : "peakAtStart";
  } else if (isSamePoint(peak, end)) {
    shape = "peakAtEnd";
  }

  let introKey: "next" | "inProgress" | "selected" = "next";
  if (isSelected) {
    introKey = "selected";
  } else if (isInProgress) {
    introKey = "inProgress";
  }

  const minutes = getPassMinutes(pass);
  const intro = t(`answer.${introKey}`, {
    station: t(`station.${station}`),
    city: t(`cities:${city.id}`),
    when: getWhen(t, pass, now, city, locale),
    duration: minutes === 0 ? t("duration.underMinute") : t("duration.minutes", { count: minutes }),
  });
  const path = t(`answer.${shape}`, {
    ...getPointValues(peak),
    start: t(`answer.start.${isInProgress ? "inProgress" : startReason}`, getPointValues(start)),
    end: t(`answer.end.${endReason}`, getPointValues(end)),
  });

  // 英文句子之間需要空格，中文不用
  return [intro, path].join(locale === "en" ? " " : "");
}
