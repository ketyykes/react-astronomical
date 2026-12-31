import {
  getPlanetOrbit,
  type HeliocentricPoint,
  type PlanetPosition,
  SOLAR_SYSTEM_PLANETS,
  type SolarSystemPlanetId,
} from "@/lib/astronomy/solar-system";

import type { Vector3 } from "./orrery/camera";

// 圖的座標：太陽在原點，海王星軌道半徑約 94，外圈半徑 100
export const RING_RADIUS = 100;
export const OUTER_RADIUS = 94;
// 海王星最遠約 30.34 天文單位
export const OUTER_AU = 30.4;

export interface MapPoint {
  x: number;
  y: number;
}

export interface MapPlanet extends MapPoint {
  id: SolarSystemPlanetId;
  radius: number;
}

// 圓點大小，壓縮距離與真實距離各一組；不按比例，真實距離時內側行星靠得很近，要畫小一點
const MARKER_RADII: Record<SolarSystemPlanetId | "sun", [number, number]> = {
  sun: [4.2, 0.8],
  mercury: [1.5, 0.4],
  venus: [1.9, 0.45],
  earth: [2.1, 0.6],
  mars: [1.7, 0.5],
  jupiter: [2.9, 2.4],
  saturn: [2.6, 2.4],
  uranus: [2.1, 2.1],
  neptune: [2.1, 2.1],
};

// 各瀏覽器與伺服器的三角函數末位可能不同，取到小數兩位才不會造成 hydration 不一致
export function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** 位置換算成圖的座標；trueness 為 0 時半徑取距離的平方根，1 時與距離成正比，之間為切換的過程 */
export function projectToMap({ x, y }: Pick<HeliocentricPoint, "x" | "y">, trueness: number) {
  const distance = Math.hypot(x, y);
  const radius = OUTER_RADIUS * (distance / OUTER_AU) ** (0.5 + trueness / 2);
  // 從北方往下看，黃經逆時針增加，因此 y 軸相反
  return { x: (x / distance) * radius, y: (-y / distance) * radius };
}

/** 立體畫面的位置：y 軸為黃經 90 度、z 軸為黃道北方，離黃道面的高度用同一個比例縮放 */
export function getMapVector(
  position: Pick<HeliocentricPoint, "x" | "y" | "latitude">,
  trueness: number,
): Vector3 {
  const { x, y } = projectToMap(position, trueness);
  return [x, -y, Math.hypot(x, y) * Math.tan((position.latitude * Math.PI) / 180)];
}

export function getMarkerRadius(id: SolarSystemPlanetId | "sun", trueness: number): number {
  const [compressed, actual] = MARKER_RADII[id];
  return round(compressed + (actual - compressed) * trueness);
}

export function getMapPlanets(positions: PlanetPosition[], trueness: number): MapPlanet[] {
  return positions.map((position) => ({
    id: position.id,
    radius: getMarkerRadius(position.id, trueness),
    ...projectToMap(position, trueness),
  }));
}

/** 各行星的軌道；一年內幾乎不變，換年份才需要重算 */
export function getOrbits(date: Date) {
  return SOLAR_SYSTEM_PLANETS.map((id) => ({ id, points: getPlanetOrbit(id, date) }));
}

export type PlanetOrbit = ReturnType<typeof getOrbits>[number];

export function getOrbitPath({ points }: PlanetOrbit, trueness: number): string {
  const line = points.map((point) => {
    const { x, y } = projectToMap(point, trueness);
    return `${round(x)} ${round(y)}`;
  });
  return `M${line.join("L")}Z`;
}
