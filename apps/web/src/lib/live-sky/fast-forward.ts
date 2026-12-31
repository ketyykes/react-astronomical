import { getBodyPosition, type SkyFrame } from "@/lib/astronomy/sky-frame";

/** 快轉停在太陽升到這個高度（度）：天色轉亮，還看得到亮星 */
export const FAST_FORWARD_END_ALTITUDE = -7;
const SEARCH_STEP = 10 * 60_000;
// 天快亮時沒有什麼好快轉的
const MIN_DURATION = 60 * 60_000;

/** 從 frame 的起點往後，天色轉亮的時刻（毫秒）；太接近時為 null */
export function getFastForwardEnd(frame: SkyFrame): number | null {
  const isBright = (time: number) =>
    getBodyPosition(frame, "sun", time).altitude >= FAST_FORWARD_END_ALTITUDE;

  let after = frame.start + SEARCH_STEP;
  while (!isBright(after)) {
    after += SEARCH_STEP;
    if (after > frame.end) return null;
  }
  let before = after - SEARCH_STEP;
  while (after - before > 1000) {
    const middle = (before + after) / 2;
    if (isBright(middle)) after = middle;
    else before = middle;
  }
  return after - frame.start < MIN_DURATION ? null : after;
}

// 起步與停止各佔的比例，中間等速
const RAMP = 0.12;

/** 播放的進度（0 至 1）換成快轉的進度，起步與停止時放慢 */
export function easeProgress(progress: number): number {
  const speed = 1 / (1 - RAMP);
  if (progress < RAMP) return (speed * progress ** 2) / (2 * RAMP);
  if (progress > 1 - RAMP) return 1 - (speed * (1 - progress) ** 2) / (2 * RAMP);
  return speed * (progress - RAMP / 2);
}
