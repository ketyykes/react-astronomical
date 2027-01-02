import type { Exoplanet } from "@/lib/exoplanets/exoplanets";

export type Vector = [number, number, number];

const DEGREE = Math.PI / 180;
/** 從地球看到的太陽半徑（度） */
export const SUN_RADIUS = 0.2666;
const SUN_TEMPERATURE = 5772;
/** 垂直方向的視角（度） */
export const FIELD = 50;

/** 地面的樣子；只依大小與接收到的星光推測，實際情況多半還不知道。不知道大小時是 none，只畫天空 */
export type SurfaceKind = "lava" | "rock" | "ice" | "cloud" | "none";

// 大於地球的這麼多倍，多半有很厚的氣體，看不到地面
const MAX_ROCKY_RADIUS = 1.9;
// 星光比這還強時，岩石會熔化；比這還弱時，水都結冰
const MELTING_STARLIGHT = 400;
const FREEZING_STARLIGHT = 0.35;

export function getSurfaceKind({ radius, starlight }: Exoplanet): SurfaceKind {
  if (radius === null) return "none";
  if (radius > MAX_ROCKY_RADIUS) return "cloud";
  if (starlight === null) return "rock";
  if (starlight > MELTING_STARLIGHT) return "lava";
  return starlight < FREEZING_STARLIGHT ? "ice" : "rock";
}

/** 看的方向（度）：方位以往右為正，仰角以地平線為 0 */
export interface Look {
  azimuth: number;
  altitude: number;
}

/** 一開始的方向；地平線在畫面下方約三分之一處 */
export const FIRST_LOOK: Look = { azimuth: 0, altitude: 8 };

export function turnLook({ azimuth, altitude }: Look, yaw: number, pitch: number): Look {
  return {
    azimuth: azimuth + yaw / DEGREE,
    altitude: Math.min(50, Math.max(-12, altitude + pitch / DEGREE)),
  };
}

/** 恆星在天空中的方向；愈大就放得愈高，才看得到大半個，窄螢幕放在中間附近 */
export function getStarLook(starSize: number, isWide: boolean): Look {
  return {
    azimuth: isWide ? 14 : 3,
    altitude: Math.min(28, 15 + 0.5 * SUN_RADIUS * starSize),
  };
}

/** 右方、前方、上方為座標軸的方向 */
export function getDirection({ azimuth, altitude }: Look): Vector {
  const [a, h] = [azimuth * DEGREE, altitude * DEGREE];
  return [Math.cos(h) * Math.sin(a), Math.cos(h) * Math.cos(a), Math.sin(h)];
}

/** 鏡頭的右方、上方與背後，依序排成 9 個數字 */
export function getAxes({ azimuth, altitude }: Look): number[] {
  const [a, h] = [azimuth * DEGREE, altitude * DEGREE];
  return [
    Math.cos(a),
    -Math.sin(a),
    0,
    -Math.sin(h) * Math.sin(a),
    -Math.sin(h) * Math.cos(a),
    Math.cos(h),
    -Math.cos(h) * Math.sin(a),
    -Math.cos(h) * Math.cos(a),
    -Math.sin(h),
  ];
}

/** 方向在畫面上的位置（CSS 像素，由左上角起算）；在背後時為 null */
export function projectLook(target: Look, look: Look, width: number, height: number) {
  const direction = getDirection(target);
  const axes = getAxes(look);
  const [x, y, z] = [0, 3, 6].map((start) =>
    direction.reduce((sum, value, axis) => sum + value * axes[start + axis], 0),
  );
  if (z > -0.05) return null;
  const focal = getFocal(height);
  return { x: width / 2 + (x / -z) * focal, y: height / 2 - (y / -z) * focal };
}

/** 焦距（CSS 像素）；畫面中央的角度乘上它就是大小 */
export const getFocal = (height: number): number => height / 2 / Math.tan((FIELD / 2) * DEGREE);

/** 黑體在這個溫度（K）下看起來的顏色，線性的 RGB；近似式取自 Tanner Helland */
export function getStarColor(temperature: number): Vector {
  const t = Math.min(400, Math.max(10, temperature / 100));
  const red = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332;
  const green = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755;
  const blue = t >= 66 ? 255 : 138.52 * Math.log(Math.max(1, t - 10)) - 305.04;
  return [red, green, blue].map(
    (value) => (Math.min(255, Math.max(0, value)) / 255) ** 2.2,
  ) as Vector;
}

/** 曝光：眼睛會適應明暗，因此星光差很多倍時畫面只差一點 */
export const getExposure = (starlight: number): number =>
  Math.min(1.45, Math.max(0.15, starlight ** 0.07));

/** 接收到的星光，地球 = 1；沒有資料時由恆星看起來的大小與溫度推算，兩者都沒有時當作和地球相同 */
export function getStarlight({ starlight, starSize, starTemperature }: Exoplanet): number {
  if (starlight !== null) return starlight;
  if (starSize === null) return 1;
  return starSize ** 2 * ((starTemperature ?? SUN_TEMPERATURE) / SUN_TEMPERATURE) ** 4;
}

const mixColor = (from: Vector, to: Vector, ratio: number) =>
  from.map((value, index) => value + (to[index] - value) * ratio) as Vector;

/** 雲的顏色：冷的偏藍，像木星的偏黃，被恆星烤熱的偏褐；是示意 */
export function getCloudColor(starlight: number): Vector {
  const heat = Math.min(1, Math.max(0, (Math.log10(starlight) + 1) / 4.5));
  const cool = mixColor([0.5, 0.68, 0.92], [0.95, 0.78, 0.55], Math.min(1, heat / 0.5));
  return mixColor(cool, [0.72, 0.4, 0.26], Math.max(0, heat - 0.6) / 0.4);
}
