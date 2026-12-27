import type { Launch } from "./launches.server";

export type LaunchTimePrecision = "exact" | "hour" | "date" | "month" | "quarter" | "year";

const HOUR_MS = 60 * 60_000;

// Launch Library 2 的 net_precision 縮寫（/2.3.0/config/net_precisions/）。
// 週（WK）不能顯示單一日期，歸為月；半年、年、會計年度、十年等未列出者一律視為年
const PRECISIONS = new Map<string, LaunchTimePrecision>([
  ["SEC", "exact"],
  ["MIN", "exact"],
  ["HR", "hour"],
  ["AM", "date"],
  ["PM", "date"],
  ["DAY", "date"],
  ["WK", "month"],
  ["M", "month"],
  ["Q1", "quarter"],
  ["Q2", "quarter"],
  ["Q3", "quarter"],
  ["Q4", "quarter"],
]);

const COMPLETED_STATUSES = new Set(["Success", "Failure", "Partial Failure", "Deployed"]);

export function getLaunchTimePrecision(precision: string): LaunchTimePrecision {
  // 未知的精度取最保守的年，避免顯示尚未確定的細節
  return PRECISIONS.get(precision) ?? "year";
}

// 超過這個時間仍沒有結果，視為來源資料尚未更新
function getExpiry({ net, precision }: Launch): number {
  const year = net.getUTCFullYear();
  const month = net.getUTCMonth();

  // 時間未定者的 net 只是占位值，以所屬期間（UTC）結束為準
  switch (getLaunchTimePrecision(precision)) {
    case "exact":
    case "hour":
      return net.getTime() + HOUR_MS;
    case "date":
      return Date.UTC(year, month, net.getUTCDate() + 1) - 1;
    case "month":
      return Date.UTC(year, month + 1) - 1;
    case "quarter":
      return Date.UTC(year, month - (month % 3) + 3) - 1;
    case "year":
      return Date.UTC(year + 1, 0) - 1;
  }
}

/** 尚未完成且未過期的發射，依時間排序；飛行中的項目也包含在內 */
export function getUpcomingLaunches(launches: Launch[], now: Date): Launch[] {
  return launches
    .filter(
      (launch) => !COMPLETED_STATUSES.has(launch.status) && now.getTime() <= getExpiry(launch),
    )
    .sort((a, b) => a.net.getTime() - b.net.getTime());
}

export function getNextLaunch(launches: Launch[], now: Date): Launch | null {
  // 飛行中代表已經升空，不算下一次發射
  const next = getUpcomingLaunches(launches, now).find((launch) => launch.status !== "In Flight");
  return next ?? null;
}
