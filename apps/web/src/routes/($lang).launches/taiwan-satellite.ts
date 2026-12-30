import { hasResult } from "@/lib/launch-time";
import type { Launch, LaunchSchedule } from "@/lib/launches";

// 福衛八號第二顆（FS-8B）搭 SpaceX 的共乘任務；名稱以 Launch Library 2 的寫法比對
const MISSION_PATTERN = /^Transporter[ -]19\b/;

/** 這次發射是否載著台灣的衛星 */
export const carriesTaiwanSatellite = ({ mission }: Pick<Launch, "mission">) =>
  mission !== null && MISSION_PATTERN.test(mission);

/**
 * scheduled 還沒發射、launching 已經到了時刻或飛行中但還沒有結果、launched 有結果；時間以來源為準。
 * unlisted 是來源沒有列出：還沒排進清單、發射超過三天，或完全沒有資料，三種無法分辨，因此只說公布過的目標
 */
export type TaiwanSatellite =
  | { kind: "scheduled" | "launching" | "launched"; launch: Launch }
  | { kind: "unlisted" | "unknown" };

/** 福衛八號第二顆的發射狀況 */
export function getTaiwanSatellite(schedule: LaunchSchedule | null, now: Date): TaiwanSatellite {
  const launch = [...(schedule?.upcoming ?? []), ...(schedule?.recent ?? [])].find(
    carriesTaiwanSatellite,
  );
  // 清單沒有載入時，不能說清單裡沒有
  if (!launch) return { kind: schedule ? "unlisted" : "unknown" };
  if (hasResult(launch)) return { kind: "launched", launch };
  const isPast =
    launch.precision === "SEC" || launch.precision === "MIN" ? launch.net <= now : false;
  return { kind: isPast || launch.status === "In Flight" ? "launching" : "scheduled", launch };
}
