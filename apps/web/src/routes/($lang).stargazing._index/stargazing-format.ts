import type { StargazingNight } from "@/lib/astronomy/stargazing.server";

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
