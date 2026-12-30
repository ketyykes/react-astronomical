import { hasResult } from "@/lib/launch-time";
import type { Launch, LaunchSchedule } from "@/lib/launches";

// 福衛八號第二顆（FS-8B）搭 SpaceX 的共乘任務；名稱以 Launch Library 2 的寫法比對
const MISSION_PATTERN = /^Transporter[ -]19\b/;

/** 這次發射是否載著台灣的衛星 */
export const carriesTaiwanSatellite = ({ mission }: Pick<Launch, "mission">) =>
  mission !== null && MISSION_PATTERN.test(mission);

/**
 * scheduled 還沒發射、launching 已經到了時刻或飛行中但還沒有結果、launched 有結果；時間以來源為準。
 * unlisted 是來源沒有列出：還沒排進清單、發射超過三天，或完全沒有資料，三種無法分辨，因此只說公布過的目標。
 * 目標的月份過了又找不到時是 overdue，不再說以那個月為目標
 */
export type TaiwanSatellite =
  | { kind: "scheduled" | "launching" | "launched"; launch: Launch }
  | { kind: "unlisted" | "unknown" | "overdue" };

// 國家太空中心公布的目標是 2027 年 2 月
const TARGET_END = new Date("2027-03-01T00:00:00+08:00");

/** 福衛八號第二顆的發射狀況 */
export function getTaiwanSatellite(schedule: LaunchSchedule | null, now: Date): TaiwanSatellite {
  const launch = [...(schedule?.upcoming ?? []), ...(schedule?.recent ?? [])].find(
    carriesTaiwanSatellite,
  );
  // 清單沒有載入時，不能說清單裡沒有
  if (!launch) {
    if (now > TARGET_END) return { kind: "overdue" };
    return { kind: schedule ? "unlisted" : "unknown" };
  }
  if (hasResult(launch)) return { kind: "launched", launch };
  const isPast =
    launch.precision === "SEC" || launch.precision === "MIN" ? launch.net <= now : false;
  return { kind: isPast || launch.status === "In Flight" ? "launching" : "scheduled", launch };
}
