import type { ChartPoint } from "@/lib/astronomy/sky-chart.server";
import { getSunPosition, type SunDay } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";

const STEP = 10 * 60_000;
const HOUR = 6 * STEP;
const DEGREE = Math.PI / 180;

/** 太陽在圓形天空上的位置，投影與星圖相同：半徑 100 是地平線，北在上、東在左 */
export function getSunPoint(time: number, city: City): ChartPoint {
  const { altitude, azimuth } = getSunPosition(time, city);
  // 日出與日落時太陽中心略低於地平線，畫在圓周上
  const radius = Math.min(100, 100 * Math.tan(((90 - altitude) / 2) * DEGREE));
  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    x: round(-radius * Math.sin(azimuth * DEGREE)),
    y: round(-radius * Math.cos(azimuth * DEGREE)),
  };
}

function getTimes(start: number, end: number, step: number): number[] {
  const first = Math.floor(start / step) + 1;
  const count = Math.max(Math.ceil(end / step) - first, 0);
  return Array.from({ length: count }, (_, index) => (first + index) * step);
}

/** 日出到日落的路徑 */
export function getSunPath({ morning, evening }: SunDay, city: City): ChartPoint[] {
  const times = [
    morning.horizon,
    ...getTimes(morning.horizon, evening.horizon, STEP),
    evening.horizon,
  ];
  return times.map((time) => getSunPoint(time, city));
}

/** 路徑上每個整點的位置 */
export function getHourPoints({ morning, evening }: SunDay, city: City): ChartPoint[] {
  return getTimes(morning.horizon, evening.horizon, HOUR).map((time) => getSunPoint(time, city));
}

/** 正午的太陽在正南方或正北方；接近天頂時也依此判斷 */
export function getNoonDirection(day: SunDay, city: City): "n" | "s" {
  return getSunPoint(day.noon, city).y > 0 ? "s" : "n";
}
