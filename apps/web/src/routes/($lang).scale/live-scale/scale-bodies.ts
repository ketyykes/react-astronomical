import type { ScaleObjectId } from "@/lib/physics/cosmic-scale";

import type { CloudId } from "./point-clouds";

type Color = [red: number, green: number, blue: number];

const DEGREE = Math.PI / 180;

/** 球體；貼圖的名稱對應 scale-renderer.ts 的 TEXTURES */
export interface Sphere {
  kind: "sphere";
  texture?: "moon" | "earth" | "jupiter" | "sun";
  // 貼圖涵蓋的經度（度）
  span?: number;
  // 一開始朝向我們的經度，以及每秒轉幾度；月球永遠以同一面朝著地球
  longitude?: number;
  spin?: number;
  tilt?: number;
  air?: Color;
  bright?: number;
  // 恆星的顏色與對流的紋路：大小、明暗、邊緣起伏
  glow?: Color;
  boil?: [scale: number, contrast: number, edge: number];
}

/** 照片；範圍以天體的大小為 1，依照片的視野與天體的距離換算 */
export interface Photo {
  kind: "photo";
  width: number;
  height: number;
  // 天體的中心離照片中心多遠
  offset?: [x: number, y: number];
  fade: [from: number, to: number];
  black?: number;
  bright?: number;
  isSolid?: boolean;
}

/** 只有光點、軌道或黑洞的天體沒有其他設定；站在地面上的沿用比例圖的圖形 */
export type Body = Sphere | Photo | { kind: "orbits" } | { kind: "hole" } | { kind: "points" };

export const BODIES: Partial<Record<ScaleObjectId, Body>> = {
  "neutron-star": {
    kind: "sphere",
    spin: 50,
    tilt: 0.5,
    glow: [0.5, 0.95, 1.9],
    boil: [3.2, 0.7, 0],
  },
  // 照片涵蓋南北 443 公里
  taiwan: {
    kind: "photo",
    width: 1.124,
    height: 1.124,
    fade: [0.5, 0.98],
    isSolid: true,
    bright: 1.1,
  },
  moon: { kind: "sphere", texture: "moon", span: 200, longitude: 0 },
  earth: {
    kind: "sphere",
    texture: "earth",
    span: 360,
    longitude: 121,
    spin: 1.5,
    tilt: -0.28,
    air: [0.22, 0.48, 1.0],
  },
  jupiter: {
    kind: "sphere",
    texture: "jupiter",
    span: 360,
    longitude: -60,
    spin: 3,
    tilt: 0.05,
    bright: 1.25,
  },
  sun: {
    kind: "sphere",
    texture: "sun",
    span: 360,
    spin: 1,
    glow: [2.1, 1.12, 0.36],
    boil: [16, 0.5, 0],
  },
  arcturus: { kind: "sphere", spin: 0.6, glow: [1.9, 0.72, 0.17], boil: [9, 0.7, 0] },
  betelgeuse: { kind: "sphere", spin: 0.3, glow: [1.5, 0.34, 0.07], boil: [3.2, 1, 0.1] },
  "neptune-orbit": { kind: "orbits" },
  "black-hole": { kind: "hole" },
  // 暗雲在照片中央偏左下
  "dark-cloud": {
    kind: "photo",
    width: 1.91,
    height: 1.91,
    offset: [-0.02, -0.02],
    fade: [0.52, 0.98],
    isSolid: true,
  },
  "oort-cloud": { kind: "points" },
  "orion-nebula": {
    kind: "photo",
    width: 0.94,
    height: 0.73,
    fade: [0.7, 1],
    black: 0.03,
    bright: 1.25,
  },
  "hercules-cluster": { kind: "points" },
  "tarantula-nebula": {
    kind: "photo",
    width: 1.5,
    height: 1.5,
    offset: [-0.1, 0.02],
    fade: [0.3, 0.95],
    black: 0.1,
    bright: 1.25,
  },
  "large-magellanic-cloud": {
    kind: "photo",
    width: 0.68,
    height: 0.76,
    fade: [0.55, 1],
    black: 0.07,
    bright: 1.35,
  },
  "milky-way": { kind: "photo", width: 1.05, height: 1.05, fade: [0.86, 1], bright: 1.15 },
  "hercules-a": {
    kind: "photo",
    width: 1.06,
    height: 0.753,
    offset: [0.005, -0.015],
    fade: [0.7, 1.02],
    black: 0.07,
    bright: 1.3,
  },
  "local-group": { kind: "points" },
  "local-supercluster": { kind: "points" },
  "sloan-great-wall": { kind: "points" },
  "observable-universe": { kind: "points" },
};

/** 光點的亮度與大小；球狀分布的慢慢旋轉，看得出是立體的，扁平的固定不動 */
export const CLOUDS: Record<
  CloudId,
  { bright: number; size: number; speed?: number; tilt?: number }
> = {
  "oort-cloud": { bright: 1.5, size: 1.1, speed: 0.03, tilt: 0.5 },
  "hercules-cluster": { bright: 1, size: 1, speed: 0.02, tilt: 0.3 },
  "large-magellanic-cloud": { bright: 1.3, size: 1 },
  "local-group": { bright: 1.5, size: 2 },
  "local-supercluster": { bright: 1.7, size: 1.3 },
  "sloan-great-wall": { bright: 1.5, size: 1.2 },
  "observable-universe": { bright: 1, size: 1, speed: 0.03, tilt: 0.35 },
};

// 半長軸是海王星的幾分之幾、週期（年）與顏色
const NEPTUNE_AXIS = 30.069;
const PLANETS: [axis: number, period: number, color: Color][] = [
  [0.387, 0.241, [0.72, 0.66, 0.6]],
  [0.723, 0.615, [0.95, 0.82, 0.58]],
  [1, 1, [0.42, 0.66, 1]],
  [1.524, 1.881, [1, 0.5, 0.32]],
  [5.203, 11.86, [0.92, 0.72, 0.52]],
  [9.583, 29.46, [0.9, 0.8, 0.56]],
  [19.19, 84.01, [0.56, 0.86, 0.92]],
  [NEPTUNE_AXIS, 164.8, [0.4, 0.58, 1]],
];
export const ORBIT_COLORS = PLANETS.flatMap(([, , color]) => color);
// 畫面上每秒過幾年
const YEARS_PER_SECOND = 0.3;

/** 各行星軌道的半徑（海王星是 1）與角度；速度依真正的週期，起點是示意 */
export function getOrbits(clock: number): number[] {
  return PLANETS.flatMap(([axis, period], index) => [
    axis / NEPTUNE_AXIS,
    (2.2 + index * 1.7 + (2 * Math.PI * clock * YEARS_PER_SECOND) / period) % (2 * Math.PI),
  ]);
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (from: number, to: number, value: number) => {
  const ratio = clamp((value - from) / (to - from));
  return ratio * ratio * (3 - 2 * ratio);
};

/** 背景隨縮放改變：日落後的天空、星空、遠處的星系；縮放值是畫面寬度的公尺數取對數 */
export function getBackdrop(zoom: number) {
  return {
    dusk: 1 - smoothstep(4.45, 5.6, zoom),
    stars:
      smoothstep(4.3, 5.8, zoom) *
      (1 - 0.8 * smoothstep(20, 22, zoom)) *
      (1 - smoothstep(24.5, 26, zoom)),
    galaxies: smoothstep(20.5, 22.5, zoom) * (1 - smoothstep(25, 26.7, zoom)),
  };
}

/** 球體朝向我們的經度（弧度） */
export const getTurn = ({ longitude = 0, spin = 0 }: Sphere, clock: number) =>
  (longitude - spin * clock) * DEGREE;
