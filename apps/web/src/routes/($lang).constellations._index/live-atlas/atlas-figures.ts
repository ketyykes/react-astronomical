import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";

import data from "./figures.json";

export type Vector = [number, number, number];

export interface Figure {
  id: IauConstellationId;
  // 中心的方向（J2000 赤道座標的單位向量）與範圍的半徑（度）
  center: Vector;
  radius: number;
  // 每一段連線兩端的方向
  segments: [Vector, Vector][];
  // 圖在天球上的位置，見 generate-constellation-figures.ts；沒有自己的圖時為 null
  art: number[] | null;
}

const DEGREE = Math.PI / 180;

/** 赤經與赤緯（度）的單位向量 */
export function toDirection(ra: number, dec: number): Vector {
  const [a, d] = [ra * DEGREE, dec * DEGREE];
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}

/** 一條折線是「赤經 赤緯 赤經 赤緯…」 */
function getSegments(line: string): [Vector, Vector][] {
  const values = line.split(" ").map(Number);
  const points = Array.from({ length: values.length / 2 }, (_, index) =>
    toDirection(values[index * 2], values[index * 2 + 1]),
  );
  return points.slice(1).map((point, index) => [points[index], point]);
}

/** 88 個星座，順序和 figures.json 相同 */
export const FIGURES: Figure[] = data.map(({ id, center, radius, lines, art }) => ({
  id: id as IauConstellationId,
  center: toDirection(center[0], center[1]),
  radius,
  segments: lines.flatMap(getSegments),
  art,
}));

// 和別的星座畫在同一張圖上：蛇夫抓著巨蛇，船底、船尾、船帆合成一艘船
const SHARED_ART: Partial<Record<IauConstellationId, IauConstellationId>> = {
  ser: "oph",
  pup: "car",
  vel: "car",
};

/** 選到這個星座時，亮起來的圖屬於哪個星座 */
export const getArtOwner = (id: IauConstellationId): IauConstellationId => SHARED_ART[id] ?? id;

export const getFigure = (id: IauConstellationId): Figure =>
  FIGURES.find((figure) => figure.id === id)!;
