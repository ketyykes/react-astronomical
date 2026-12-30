import type { Launch } from "./launches";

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

// 時間未定或暫停倒數，來源填的時刻不能當成預定發射時間
const UNSETTLED_STATUSES = new Set(["TBD", "Hold"]);

const NEXT_LAUNCH_PRECISIONS = new Set<LaunchTimePrecision>(["exact", "hour", "date"]);

export function getLaunchTimePrecision(precision: string): LaunchTimePrecision {
  // 未知的精度取最保守的年，避免顯示尚未確定的細節
  return PRECISIONS.get(precision) ?? "year";
}

// 時間未定者的 net 只是占位值，以所屬期間（UTC）結束為準
function getPeriodEnd({ net, precision }: Launch): number {
  const year = net.getUTCFullYear();
  const month = net.getUTCMonth();

  switch (getLaunchTimePrecision(precision)) {
    case "exact":
    case "hour":
      return net.getTime();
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

// 超過這個時間仍沒有結果，視為來源資料尚未更新
function getExpiry(launch: Launch): number {
  const precision = getLaunchTimePrecision(launch.precision);
  const periodEnd = getPeriodEnd(launch);
  return precision === "exact" || precision === "hour" ? periodEnd + HOUR_MS : periodEnd;
}

/** 尚未完成且未過期的發射，依時間排序，時間未定者排在所屬期間的最後；飛行中的項目也包含在內 */
export function getUpcomingLaunches(launches: Launch[], now: Date): Launch[] {
  return launches
    .filter(
      (launch) => !COMPLETED_STATUSES.has(launch.status) && now.getTime() <= getExpiry(launch),
    )
    .sort((a, b) => getPeriodEnd(a) - getPeriodEnd(b));
}

// 已有結果，或時刻確定而且已經過期；只確定到日期的，不知道有沒有發射，不算
function isLaunched(launch: Launch, now: Date): boolean {
  if (COMPLETED_STATUSES.has(launch.status)) return true;
  return (
    getLaunchTimePrecision(launch.precision) === "exact" &&
    !UNSETTLED_STATUSES.has(launch.status) &&
    now.getTime() > getExpiry(launch)
  );
}

/** 有沒有結果；沒有結果的只是時刻已過 */
export const hasResult = ({ status }: Launch) => COMPLETED_STATUSES.has(status);

/** 最近 days 天內的發射，由近到遠；包含時刻已過、來源還沒有寫結果的，否則剛發射完的那次會消失 */
export function getRecentLaunches(launches: Launch[], now: Date, days: number): Launch[] {
  const from = now.getTime() - days * 24 * HOUR_MS;
  return launches
    .filter((launch) => launch.net.getTime() >= from && isLaunched(launch, now))
    .sort((a, b) => b.net.getTime() - a.net.getTime());
}

export function getNextLaunch(launches: Launch[], now: Date): Launch | null {
  // 飛行中代表已經升空，不算下一次發射；只確定月、季、年的項目無法判斷先後，也略過
  const next = getUpcomingLaunches(launches, now).find(
    (launch) =>
      launch.status !== "In Flight" &&
      NEXT_LAUNCH_PRECISIONS.has(getLaunchTimePrecision(launch.precision)),
  );
  return next ?? null;
}

/** 倒數的目標時刻；時間精確到分鐘以內，且不是未定或暫停時才倒數 */
export function getCountdownTarget(launch: Launch | null): Date | null {
  if (
    !launch ||
    UNSETTLED_STATUSES.has(launch.status) ||
    getLaunchTimePrecision(launch.precision) !== "exact"
  ) {
    return null;
  }
  return launch.net;
}
