import type { TFunction } from "i18next";

import type { LunarDate } from "@/lib/astronomy/lunar-calendar";

type LunarText = TFunction<"lunar">;

function formatMonth(t: LunarText, { month, isLeap }: LunarDate): string {
  const name = t("months", { returnObjects: true })[month - 1];
  return isLeap ? t("leap", { month: name }) : name;
}

/** 農曆日期，例如「八月十五」「閏五月十四」 */
export function formatLunarDate(t: LunarText, date: LunarDate): string {
  return t("date", {
    month: formatMonth(t, date),
    day: t("days", { returnObjects: true })[date.day - 1],
  });
}

/** 月曆格子裡的農曆：初一寫月份，其他寫日 */
export function formatLunarDay(t: LunarText, date: LunarDate): string {
  return date.day === 1 ? formatMonth(t, date) : t("days", { returnObjects: true })[date.day - 1];
}
