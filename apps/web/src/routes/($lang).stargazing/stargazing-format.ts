import type { StargazingHour, StargazingNight } from "@/lib/astronomy/stargazing.server";

/** 天黑時段裡的整點；整晚不會全暗時，是太陽最低的那段時間 */
export function getDarkHours({ hours, dark }: StargazingNight): StargazingHour[] {
  return hours.filter(({ time }) => time >= dark.start && time < dark.end);
}

/** 月亮在這些整點裡全程、部分時間，或都不在天上 */
export function getMoonPresence(hours: StargazingHour[]): "all" | "part" | "none" {
  const count = hours.filter(({ isMoonUp }) => isMoonUp).length;
  if (count === 0) return "none";
  return count === hours.length ? "all" : "part";
}

/** 圖上的橫軸：第幾晚的範圍都是 start 加上幾天，三晚上下對齊才好比較 */
export interface ChartAxis {
  start: number;
  length: number;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** 涵蓋每一晚從第一個整點到最後一個整點後一小時的範圍 */
export function getChartAxis(nights: StargazingNight[]): ChartAxis {
  const starts = nights.map(({ hours }, index) => hours[0].time.getTime() - index * DAY);
  const ends = nights.map(({ hours }, index) => hours.at(-1)!.time.getTime() + HOUR - index * DAY);
  const start = Math.min(...starts);
  return { start, length: Math.max(...ends) - start };
}

/** 時刻在第 index 晚橫軸上的百分比，超出範圍時取頭尾 */
export function toPercent({ start, length }: ChartAxis, index: number, time: Date): number {
  const ratio = (time.getTime() - start - index * DAY) / length;
  return Math.min(Math.max(ratio, 0), 1) * 100;
}
