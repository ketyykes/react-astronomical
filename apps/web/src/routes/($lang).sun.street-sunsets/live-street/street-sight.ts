import type { Street } from "@/lib/astronomy/street-sunsets";
import { type DaySun, SUN_RADIUS } from "@/lib/live-sky/sun-light";

import {
  CELL,
  CELL_COUNT,
  DEPTH,
  EYE_HEIGHT,
  getCellStart,
  HALF_WIDTH,
  NEAR,
  type Street3d,
  TOWER_FROM,
  TOWER_TO,
} from "./street-blocks";
import { getOffset } from "./street-scene";

const DEGREE = Math.PI / 180;
/** 視野上下的範圍與鏡頭的仰角（度）；像用望遠鏡頭拍，太陽才看得清楚 */
export const FIELD = 16;
export const PITCH = 3.8;

/**
 * 光線從 y 的地方穿過一側的牆面時，至少要多高才不會被擋住。
 * 沿著街道看時光線幾乎和牆面平行，要經過好幾棟才到後面，所以每一棟都要比
 */
function getClearHeight(
  side: number,
  y: number,
  { slope, rise }: { slope: number; rise: number },
  { heights, towers }: Street3d,
): number {
  let clear = 0;
  const rows = [
    { tops: heights, from: 0, to: DEPTH },
    { tops: towers, from: TOWER_FROM, to: TOWER_TO },
  ];
  for (const { tops, from, to } of rows) {
    const [enter, leave] = [y + from / slope, y + to / slope];
    const first = Math.max(0, Math.floor((enter - NEAR) / CELL));
    const last = Math.min(CELL_COUNT - 1, Math.floor((leave - NEAR) / CELL));
    for (let index = first; index <= last; index++) {
      const top = tops[side * CELL_COUNT + index];
      // 路口沒有建築物；光線越往前越高，只要比最先碰到的地方
      if (top > 0) clear = Math.max(clear, top - (Math.max(enter, getCellStart(index)) - y) * rise);
    }
  }
  return clear;
}

/** 太陽的光線往街道的哪一側（0 左、1 右），每往前 1 公尺往旁邊與往上幾公尺 */
function getSlope(offset: number, altitude: number) {
  const slope = Math.max(Math.tan(Math.abs(offset) * DEGREE), 1e-4);
  const rise = Math.tan(altitude * DEGREE) / Math.cos(offset * DEGREE);
  return { side: offset > 0 ? 1 : 0, slope, rise };
}

/** 太陽那一側的每一格，陽光要從牆面多高的地方才照得進來（公尺） */
export function getSunTops(sun: DaySun, street: Street, shape: Street3d): Float32Array {
  const { side, ...ray } = getSlope(getOffset(sun, street), sun.altitude);
  return Float32Array.from({ length: CELL_COUNT }, (_, index) =>
    getClearHeight(side, getCellStart(index) + CELL / 2, ray, shape),
  );
}

/** 太陽沒有被建築物與地面擋住的比例，0 至 1 */
export function getSeen(sun: DaySun, street: Street, shape: Street3d): number {
  let seen = 0;
  const points = 24;
  for (let index = 0; index < points; index++) {
    // 圓盤上平均分布的點
    const away = Math.sqrt((index + 0.5) / points) * SUN_RADIUS;
    const angle = index * 2.4;
    const altitude = sun.altitude + away * Math.sin(angle) * sun.flatten;
    const { side, ...ray } = getSlope(getOffset(sun, street) + away * Math.cos(angle), altitude);
    const along = HALF_WIDTH / ray.slope;
    const isOpen = EYE_HEIGHT + along * ray.rise > getClearHeight(side, along, ray, shape);
    if (altitude > 0 && isOpen) seen += 1 / points;
  }
  return seen;
}
