import {
  type Hemisphere,
  POLAR_MAP_RADIUS,
  projectToPolarMap,
  toPolarPath,
} from "@/lib/aurora/polar-map";
import { LAND_RINGS } from "@/lib/world/land-rings";

// 由世界地圖的陸地外框換算成極區投影；純函式，前端可匯入

function createCoastline(hemisphere: Hemisphere): string {
  return LAND_RINGS.map((ring) => ring.map((point) => projectToPolarMap(point, hemisphere)))
    .filter((ring) => ring.some(({ x, y }) => Math.hypot(x, y) < POLAR_MAP_RADIUS))
    .map(toPolarPath)
    .join("");
}

const coastlines = new Map<Hemisphere, string>();

/** 陸地外框，可填色也可描邊；內容固定，第一次使用時計算一次 */
export function getCoastline(hemisphere: Hemisphere): string {
  let path = coastlines.get(hemisphere);
  if (path === undefined) {
    path = createCoastline(hemisphere);
    coastlines.set(hemisphere, path);
  }
  return path;
}
