import type { Launch, LaunchSchedule } from "@/lib/launches";

// 福衛八號第二顆（FS-8B）搭 SpaceX 的共乘任務；名稱以 Launch Library 2 的寫法比對
const MISSION_PATTERN = /^Transporter[ -]19\b/;
// 國家太空中心公布的目標是 2027 年 2 月，過了這一刻不再說是目標
const TARGET_END = Date.parse("2027-03-01T00:00:00+08:00");

/** 這次發射是否載著台灣的衛星 */
export const carriesTaiwanSatellite = ({ mission }: Pick<Launch, "mission">) =>
  mission !== null && MISSION_PATTERN.test(mission);

export type TaiwanSatellite =
  // 來源列出了這次任務，時間以來源為準
  | { kind: "scheduled" | "launched"; launch: Launch }
  // 來源沒有列出：目標月份還沒過，或已經過了
  | { kind: "target" | "past" };

/** 台灣下一顆衛星的發射狀況 */
export function getTaiwanSatellite(schedule: LaunchSchedule | null, now: Date): TaiwanSatellite {
  const scheduled = schedule?.upcoming.find(carriesTaiwanSatellite);
  if (scheduled) return { kind: "scheduled", launch: scheduled };
  const launched = schedule?.recent.find(carriesTaiwanSatellite);
  if (launched) return { kind: "launched", launch: launched };
  return { kind: now.getTime() < TARGET_END ? "target" : "past" };
}
