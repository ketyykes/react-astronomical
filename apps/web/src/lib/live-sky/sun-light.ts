import { getSunPosition } from "@/lib/astronomy/sun-times";
import type { GeoPoint } from "@/lib/webgl/globe-view";

const DEGREE = Math.PI / 180;
/** 太陽的視半徑（度） */
export const SUN_RADIUS = 0.2666;

// 太陽在各個仰角時的曝光。白天差不多，天黑時逐漸加強，但加得比眼睛適應的少，才看得出天色變暗
const GAINS = [
  [-12, 6e4],
  [-9, 1.9e4],
  [-8, 8600],
  [-7, 3700],
  [-6, 1540],
  [-5, 672],
  [-4, 316],
  [-3, 164],
  [-2, 85],
  [-1, 49],
  [0, 30.6],
  [1, 22],
  [3, 16],
  [6, 12.8],
  [15, 11],
  [30, 10],
  [90, 11],
];

/** 大氣折射把太陽抬高幾度（Sæmundsson 的公式，altitude 是沒有折射的仰角）；沉到看不見之後不再增加 */
function getRefraction(altitude: number): number {
  const shown = Math.max(altitude, -1);
  return 1.02 / 60 / Math.tan((shown + 10.3 / (shown + 5.11)) * DEGREE);
}

export interface DaySun {
  // 看到的仰角，含折射
  altitude: number;
  azimuth: number;
  // 上緣與下緣折射的量不同，貼近地平線時被壓扁的比例
  flatten: number;
}

export function getDaySun(time: number, place: GeoPoint): DaySun {
  const { altitude, azimuth } = getSunPosition(time, place);
  const lift = (edge: number) => altitude + edge + getRefraction(altitude + edge);
  return {
    altitude: lift(0),
    azimuth,
    flatten: (lift(SUN_RADIUS) - lift(-SUN_RADIUS)) / (2 * SUN_RADIUS),
  };
}

/** 曝光，以對數內插 */
export function getGain(altitude: number): number {
  const index = GAINS.findIndex(([level]) => altitude <= level);
  if (index === 0) return GAINS[0][1];
  const [low, dark] = GAINS[index - 1];
  const [high, bright] = GAINS[index];
  return dark * (bright / dark) ** ((altitude - low) / (high - low));
}
