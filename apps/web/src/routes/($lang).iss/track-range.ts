import { type IssTrack, TRACK_STEP } from "@/lib/astronomy/iss-track";

/** 繞地球一圈的時間 */
export const ORBIT_MS = 93 * 60_000;

/** 從 time（毫秒）到軌跡結束還有多久；負數代表軌跡已經用完，算不出位置 */
export function getRemainingMs({ startTime, latitudes }: IssTrack, time: number): number {
  return startTime + (latitudes.length - 1) * TRACK_STEP - time;
}
