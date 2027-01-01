import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import type { AuroraForecast, KpForecast } from "@/lib/aurora/aurora-forecast.server";
import { getDisplayKp } from "@/lib/aurora/display-kp";
import type { StormScale } from "@/lib/aurora/kp-forecast.server";
import type { AuroraPlace } from "@/lib/aurora/places";
import { getNeededKp, getOvalDistance, getReach } from "@/lib/aurora/reach";
import { formatDate, formatTime, getFormatter, getLocalDate } from "@/lib/format-time";

import type { LocalPeriod } from "./local-nights.server";

type AuroraText = TFunction<["aurora"]>;

const KM_PER_DEGREE = 111;

/** 全球共通的資料使用的時區，語系檔的文字也要一致；各地點的夜晚則用當地時間 */
export const PAGE_TIME_ZONES: Record<Locale, string> = { "zh-TW": "Asia/Taipei", en: "UTC" };

/** 圖表用的簡短日期，例如 `12/28`、`Dec 28` */
export function formatShortDay(date: Date, locale: Locale, timeZone: string): string {
  return getFormatter(locale, {
    timeZone,
    month: locale === "en" ? "short" : "numeric",
    day: "numeric",
  }).format(date);
}

/** YYYY-MM-DD 的日期，例如 `12月28日` */
export function formatDay(day: string, locale: Locale): string {
  return formatDate(new Date(day), locale, "UTC");
}

/** 當地時間的一段，例如「18:22 到隔天 08:57」；夏末可能過了午夜才天黑，起訖都在隔天 */
export function getPeriodText(t: AuroraText, period: LocalPeriod): string {
  const { start, end, startsNextDay, endsNextDay } = period;
  if (startsNextDay) return t("nights.rangeAfterMidnight", { start, end });
  return t(endsNextDay ? "nights.rangeNextDay" : "nights.range", { start, end });
}

// 中文直接寫數字，英文寫月份的名稱
function getMonthName(month: number, locale: Locale, style: "long" | "short"): string {
  if (locale !== "en") return String(month);
  return getFormatter(locale, { timeZone: "UTC", month: style }).format(
    new Date(Date.UTC(2027, month - 1, 1)),
  );
}

/** 把月份合併成連續的期間，可能跨年，例如 1、2、3、12 月是 12 月到 3 月 */
function getMonthRanges(months: number[]): [start: number, end: number][] {
  const isIncluded = (month: number) => months.includes(((month + 11) % 12) + 1);
  if (months.length === 12) return [[1, 12]];
  return months
    .filter((month) => !isIncluded(month - 1))
    .map((start) => {
      let end = start;
      while (isIncluded(end + 1)) end += 1;
      return [start, ((end - 1) % 12) + 1];
    });
}

/** 幾個月份，例如「12 月到 3 月」、「3 月和 9 月」、`December to March`；short 用在表格 */
export function formatMonths(
  t: AuroraText,
  months: number[],
  locale: Locale,
  style: "long" | "short" = "long",
): string {
  const getName = (month: number) =>
    t("months.month", { month: getMonthName(month, locale, style) });
  return getMonthRanges(months)
    .map(([start, end]) =>
      start === end
        ? getName(start)
        : t("months.range", { start: getName(start), end: getName(end) }),
    )
    .join(t("months.and"));
}

/** MM-DD 寫成月初、月中或月底；每一年會差一兩天，不必寫到日。short 用在表格 */
export function formatMonthPart(
  t: AuroraText,
  monthDay: string,
  locale: Locale,
  style: "long" | "short" = "long",
): string {
  const [month, day] = monthDay.split("-").map(Number);
  const values = { month: getMonthName(month, locale, style) };
  if (day <= 10) return t("months.parts.early", values);
  return t(day <= 20 ? "months.parts.mid" : "months.parts.late", values);
}

function getActivity(kp: number) {
  if (kp < 3) return "quiet";
  if (kp < 4) return "unsettled";
  return "active";
}

/** 這個 Kp 時極光帶離所選地點多遠，看得到時在哪裡 */
export function getReachText(t: AuroraText, kp: number, place: AuroraPlace): string {
  const distance = getOvalDistance(place, kp);
  return t(`answer.reach.${getReach(place, kp)}`, {
    kp,
    place: t(`places.${place.id}`),
    // 極光帶的位置只是平均，取到百公里
    km: Math.max(Math.round((distance * KM_PER_DEGREE) / 100), 1) * 100,
    direction: t(`answer.poleward.${place.latitude > 0 ? "north" : "south"}`),
    needed: getNeededKp(place, "low"),
  });
}

/** 英文句子之間需要空格，中文不用 */
export function joinSentences(sentences: string[], locale: Locale): string {
  return sentences.join(locale === "en" ? " " : "");
}

/** 現在的地磁活動、過去 6 小時最高的 Kp、生效中的預警，以及三天預報裡最高的 Kp 與時刻 */
export function getActivityText(
  t: AuroraText,
  forecast: Pick<KpForecast, "current" | "peak"> | null,
  { nowcast, warnings }: Pick<AuroraForecast, "nowcast" | "warnings">,
  now: Date,
  locale: Locale,
): string {
  const timeZone = PAGE_TIME_ZONES[locale];
  const getValues = ({ kp, stormScale }: { kp: number; stormScale: StormScale | null }) => ({
    kp: getDisplayKp(kp, stormScale),
    scale: stormScale,
    storm: stormScale && t(`stormScales.${stormScale}`),
  });
  const sentences: string[] = [];

  // 每分鐘的推估取不到時，改用三天預報裡目前的時段
  const latest = nowcast ?? forecast?.current;
  const latestValues = latest && getValues(latest);
  if (latestValues) {
    const key = latestValues.scale ? "storm" : getActivity(latestValues.kp);
    sentences.push(t(`kp.activity.${key}`, latestValues));
  }
  const recentValues = nowcast && getValues(nowcast.peak);
  if (recentValues && recentValues.kp > latestValues!.kp) {
    sentences.push(t(recentValues.scale ? "kp.recentStorm" : "kp.recent", recentValues));
  }

  // 只寫等級最高、已經生效的一則
  const warning = warnings?.find(({ from }) => from <= now);
  const warningValues = warning && getValues(warning);
  if (warning && warningValues) {
    const until = t("kp.until", {
      date: formatDate(warning.until, locale, timeZone),
      time: formatTime(warning.until, locale, timeZone),
    });
    let key: "warning" | "warningStorm" | "warningReached" = "warning";
    if (warningValues.scale) key = "warningStorm";
    // 已經到了，就不說可能達到
    if (latestValues && latestValues.kp >= warningValues.kp) key = "warningReached";
    sentences.push(t(`kp.${key}`, { ...warningValues, until }));
  } else if (warnings === null) {
    sentences.push(t("kp.warningsMissing"));
  }

  if (!forecast?.peak) {
    return joinSentences(sentences, locale);
  }
  const { start, end, stormScale } = forecast.peak;
  const values = getValues(forecast.peak);
  const highest = Math.max(latestValues?.kp ?? 0, warningValues?.kp ?? 0);
  if (highest > values.kp && getActivity(highest) !== "quiet") {
    // 三天預報一天只更新兩次，還沒算進上面寫的活動
    sentences.push(t("kp.peakBehind", values));
  } else if (getActivity(values.kp) === "quiet") {
    sentences.push(t("kp.peakQuiet", values));
  } else if (values.kp === latestValues?.kp) {
    // 整數 Kp 與等級一一對應，相同就代表等級也相同
    sentences.push(t("kp.peakSame", values));
  } else {
    const isSameDay = getLocalDate(start, timeZone) === getLocalDate(end, timeZone);
    const when = t(isSameDay ? "kp.when" : "kp.whenNextDay", {
      date: formatDate(start, locale, timeZone),
      start: formatTime(start, locale, timeZone),
      end: formatTime(end, locale, timeZone),
    });
    sentences.push(t(stormScale ? "kp.peakStorm" : "kp.peak", { ...values, when }));
  }
  return joinSentences(sentences, locale);
}
