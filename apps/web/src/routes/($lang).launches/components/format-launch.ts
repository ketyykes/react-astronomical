import type { TFunction } from "i18next";

import type { Locale } from "@/i18n/config";
import { formatDate, formatMonth, formatTime } from "@/lib/format-time";
import { getLaunchTimePrecision } from "@/lib/launch-time";
import type { Launch } from "@/lib/launches";
import type resources from "@/locales";

type LaunchText = (typeof resources)["zh-TW"]["launches"];

/**
 * 依來源的時間精度顯示日期與時刻，不顯示尚未確定的部分。
 * 時間未定者的 net 是世界時的占位日期，換算時區會退到前一天或前一個月，因此一律以 UTC 顯示。
 */
export function formatLaunchTime(
  t: TFunction<"launches">,
  { net, precision }: Launch,
  locale: Locale,
  timeZone: string,
): { date: string; time: string } {
  const year = net.getUTCFullYear();
  const undetermined = t("time.undetermined");

  switch (getLaunchTimePrecision(precision)) {
    case "exact":
      return {
        date: formatDate(net, locale, timeZone, "short"),
        time: formatTime(net, locale, timeZone),
      };
    case "hour":
      return {
        date: formatDate(net, locale, timeZone, "short"),
        time: t("time.aroundHour", { hour: getHour(net, locale, timeZone) }),
      };
    case "date":
      return { date: formatDate(net, locale, "UTC", "short"), time: undetermined };
    case "month":
      return { date: formatMonth(net, locale, "UTC", "short"), time: undetermined };
    case "quarter":
      return {
        date: t("time.quarter", { year, quarter: Math.floor(net.getUTCMonth() / 3) + 1 }),
        time: undetermined,
      };
    case "year":
      return { date: t("time.year", { year }), time: undetermined };
  }
}

/** 開頭句子裡的時間；下一次發射至少確定到日 */
export function formatNextLaunchTime(
  t: TFunction<"launches">,
  { net, precision }: Launch,
  locale: Locale,
  timeZone: string,
  city: string,
): string {
  switch (getLaunchTimePrecision(precision)) {
    case "exact":
      return t("time.exact", {
        date: formatDate(net, locale, timeZone),
        time: formatTime(net, locale, timeZone),
        city,
      });
    case "hour":
      return t("time.hour", {
        date: formatDate(net, locale, timeZone),
        hour: getHour(net, locale, timeZone),
        city,
      });
    default:
      return t("time.date", { date: formatDate(net, locale, "UTC") });
  }
}

/** 句子裡的時間，任何精度都可以；有時刻時寫出是哪個城市的時間 */
export function formatLaunchMoment(
  t: TFunction<"launches">,
  launch: Launch,
  locale: Locale,
  timeZone: string,
  city: string,
): string {
  const precision = getLaunchTimePrecision(launch.precision);
  if (precision === "exact" || precision === "hour") {
    return formatNextLaunchTime(t, launch, locale, timeZone, city);
  }
  return t("time.date", { date: formatLaunchTime(t, launch, locale, timeZone).date });
}

function getHour(date: Date, locale: Locale, timeZone: string): string {
  return formatTime(date, locale, timeZone).slice(0, 2);
}

// 來源以「TBD?」表示編號還沒公布，例如「SatNet LEO Group TBD?」
const UNNUMBERED = /\s*\bTBD\?*$/;

/** 任務名稱與編號是否未定；只有「TBD?」時沒有名稱 */
export function parseMission(mission: string | null): {
  name: string | null;
  isUnnumbered: boolean;
} {
  const name = mission?.replace(UNNUMBERED, "") ?? null;
  return { name: name || null, isUnnumbered: Boolean(name) && name !== mission };
}

// 以下的原文不可放進 defaultValue，否則其中的 {{…}}、$t(…) 會被 i18next 當成樣板處理

/** 發射場名稱；來源的格式是「名稱, 地區」，以名稱對應翻譯，清單以外的顯示原文 */
export function getSiteName(t: TFunction<"launches">, location: string): string {
  const [site] = location.split(",");
  return t(`sites.${site as keyof LaunchText["sites"]}`, { defaultValue: "" }) || location;
}

/** 狀態的縮寫不在清單內時顯示原文 */
export function getStatusName(t: TFunction<"launches">, status: string): string {
  return t(`status.${status as keyof LaunchText["status"]}`, { defaultValue: "" }) || status;
}

/** 軌道的縮寫不在清單內時顯示原文 */
export function getOrbitName(t: TFunction<"launches">, orbit: string): string {
  return t(`orbits.${orbit as keyof LaunchText["orbits"]}`, { defaultValue: "" }) || orbit;
}
