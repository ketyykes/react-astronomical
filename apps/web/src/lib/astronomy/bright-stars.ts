import type { NamedStarId } from "@/lib/astronomy/sky-chart.server";

// 南方的一等星。星圖上沒有標名稱：南十字座很小，標了星名就放不下星座名稱
export type SouthernStarId = "rigilKentaurus" | "hadar" | "acrux" | "mimosa";
export type StarId = NamedStarId | SouthernStarId;

// J2000 赤道座標（度）
export const SOUTHERN_STARS: [SouthernStarId, number, number][] = [
  ["rigilKentaurus", 219.91, -60.83],
  ["hadar", 210.96, -60.37],
  ["acrux", 186.65, -63.1],
  ["mimosa", 191.93, -59.69],
];

// 視星等，和星座頁相同，取自 HYG 4.1 恆星目錄（授權見 constellations.server.ts）。
// 南門二是肉眼分不開的雙星，取合起來的亮度
export const STAR_MAGNITUDES: Record<StarId, number> = {
  sirius: -1.44,
  canopus: -0.62,
  rigilKentaurus: -0.27,
  arcturus: -0.05,
  vega: 0.03,
  capella: 0.08,
  rigel: 0.18,
  procyon: 0.4,
  achernar: 0.45,
  betelgeuse: 0.45,
  hadar: 0.61,
  altair: 0.76,
  acrux: 0.77,
  aldebaran: 0.87,
  spica: 0.98,
  antares: 1.06,
  pollux: 1.16,
  fomalhaut: 1.17,
  deneb: 1.25,
  mimosa: 1.25,
  regulus: 1.36,
  polaris: 1.97,
};
