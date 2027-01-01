import type { MarsPlace } from "../mars-places";

/** 一塊等距圓柱投影的範圍（度） */
export interface TerrainBounds {
  west: number;
  east: number;
  south: number;
  north: number;
}

export const WHOLE: TerrainBounds = { west: -180, east: 180, south: -90, north: 90 };

/** 靠近看時另外下載的細節：範圍與影像大小；scripts/generate-mars-terrain.ts 依此產生 */
export const DETAILS: Record<MarsPlace, { bounds: TerrainBounds; size: [number, number] }> = {
  olympus: { bounds: { west: -146, east: -122, south: 6.5, north: 30.5 }, size: [1024, 1024] },
  valles: { bounds: { west: -98, east: -34, south: -20, north: 4 }, size: [2048, 768] },
  gale: { bounds: { west: 133.8, east: 141.8, south: -9.4, north: -1.4 }, size: [1024, 1024] },
  hellas: { bounds: { west: 44, east: 97, south: -62, north: -22 }, size: [1024, 768] },
  northCap: { bounds: { west: -180, east: 180, south: 68, north: 90 }, size: [2048, 512] },
};

/**
 * 地形圖由上而下疊了三張一樣大的灰階圖：往東的坡度、往北的坡度、高度。
 * 坡度取平方根再放大，平緩的地方才有足夠的色階
 */
export const SLOPE_SCALE = 180;
// 相對火星平均高度的公里數，亮度 0 與 255
export const LOWEST_KM = -8.5;
export const HIGHEST_KM = 21.5;
export const RADIUS_KM = 3389.5;
