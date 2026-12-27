import { getFormatter } from "@/lib/format-time";

const DAY = 86_400_000;

/** 城市當地日期，格式為 YYYY-MM-DD */
export function getLocalDate(date: Date, timeZone: string): string {
  return getFormatter("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** 兩個當地日期相差的天數 */
export function getDaysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / DAY;
}
