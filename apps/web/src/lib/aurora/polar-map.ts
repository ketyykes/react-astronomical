import type { GeoPoint, MapPoint } from "@/lib/astronomy/iss-track";

// 極區地圖的座標：以極點為原點的方位等距投影，1 單位為 0.1 度；純函式，前端可匯入

export type Hemisphere = "north" | "south";

/** 地圖邊緣（緯度 40 度，才放得下荷巴特）與極點相差的度數 */
export const POLAR_MAP_DEGREES = 50;
const UNITS_PER_DEGREE = 10;
/** 地圖的半徑；路徑會超出邊緣，繪製時以這個半徑的圓裁切 */
export const POLAR_MAP_RADIUS = POLAR_MAP_DEGREES * UNITS_PER_DEGREE;

/** 地圖上每一層的最低機率（%） */
export const PROBABILITY_LEVELS = [5, 10, 20, 30, 50, 70];

const RADIANS = Math.PI / 180;

/**
 * 從極點上方往下看的位置，y 向下為正。
 * 北半球的本初子午線朝下，東經以逆時針增加；南半球的本初子午線朝上，東經以順時針增加。
 * 兩者的東經 90 度都在右邊。
 */
export function projectToPolarMap(
  { latitude, longitude }: GeoPoint,
  hemisphere: Hemisphere,
): MapPoint {
  const sign = hemisphere === "north" ? 1 : -1;
  const distance = (90 - sign * latitude) * UNITS_PER_DEGREE;
  return {
    x: distance * Math.sin(longitude * RADIANS),
    y: sign * distance * Math.cos(longitude * RADIANS),
  };
}

/** 封閉的外框，座標取整並寫成相對位移以縮小體積；取整後少於三點時為空字串 */
export function toPolarPath(ring: MapPoint[]): string {
  const points = ring
    .map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) }))
    .filter(({ x, y }, index, all) => {
      const previous = all.at(index - 1)!;
      return x !== previous.x || y !== previous.y;
    });
  if (points.length < 3) {
    return "";
  }
  const steps = points
    .slice(1)
    .map(({ x, y }, index) => `${x - points[index].x} ${y - points[index].y}`);
  return `M${points[0].x} ${points[0].y}l${steps.join(" ").replaceAll(" -", "-")}z`;
}
