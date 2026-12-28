import type { SolarSystemPlanetId } from "@/lib/astronomy/solar-system";

// 兩軸的範圍，容得下資料中所有的行星；星光的左端比右端大，熱的在左邊
const STARLIGHT_RANGE = [2e6, 4e-5] as const;
const RADIUS_RANGE = [0.25, 100] as const;

export const STARLIGHT_TICKS = [10_000, 100, 1, 0.01, 0.0001];
export const RADIUS_TICKS = [0.5, 1, 2, 5, 10, 20, 50];

/**
 * 可能有液態水的星光範圍（地球 = 1），取 Kopparapu 等人 2014 年表 1 較寬的一組界線：
 * 內側是太陽這類恆星的 1.78 倍，外側是最冷的紅矮星（2600 K）的 0.2 倍
 */
export const LIQUID_WATER_STARLIGHT = [0.2, 1.8] as const;

interface SolarSystemPoint {
  id: SolarSystemPlanetId;
  starlight: number;
  radius: number;
}

function createSolarSystemPoint(id: SolarSystemPlanetId, sunDistanceAu: number, radius: number) {
  return { id, starlight: 1 / sunDistanceAu ** 2, radius };
}

/** 半徑與距離取自 https://nssdc.gsfc.nasa.gov/planetary/factsheet/planet_table_ratio.html */
export const SOLAR_SYSTEM: SolarSystemPoint[] = [
  createSolarSystemPoint("mercury", 0.387, 0.383),
  createSolarSystemPoint("venus", 0.723, 0.949),
  createSolarSystemPoint("earth", 1, 1),
  createSolarSystemPoint("mars", 1.52, 0.532),
  createSolarSystemPoint("jupiter", 5.2, 11.21),
  createSolarSystemPoint("saturn", 9.57, 9.45),
  createSolarSystemPoint("uranus", 19.17, 4.01),
  createSolarSystemPoint("neptune", 30.18, 3.88),
];

function getFraction(value: number, [start, end]: readonly [number, number]): number {
  return Math.log(value / start) / Math.log(end / start);
}

/** 星光在橫軸的位置，0 是左端、1 是右端 */
export function getStarlightFraction(starlight: number): number {
  return getFraction(starlight, STARLIGHT_RANGE);
}

/** 大小在縱軸的位置，0 是上端、1 是下端 */
export function getRadiusFraction(radius: number): number {
  return 1 - getFraction(radius, RADIUS_RANGE);
}

/** 在圖上的位置，以圖的寬高為 1，左上角是原點 */
export function getPosition({ starlight, radius }: { starlight: number; radius: number }) {
  return { x: getStarlightFraction(starlight), y: getRadiusFraction(radius) };
}

interface ChartPlanet {
  id: string;
  starlight: number | null;
  radius: number | null;
}

interface Point {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

/** 在圖上的位置（像素）；缺少大小或星光時為 null */
export function getPixel({ starlight, radius }: ChartPlanet, { width, height }: Size) {
  if (starlight === null || radius === null) {
    return null;
  }
  const { x, y } = getPosition({ starlight, radius });
  return { x: x * width, y: y * height };
}

// 點選時容許的誤差（像素）
const MAX_POINTER_DISTANCE = 24;

function findLowest<P extends ChartPlanet>(
  planets: P[],
  size: Size,
  getCost: (pixel: Point, planet: P) => number,
): P | null {
  let best: P | null = null;
  let lowest = Infinity;
  for (const planet of planets) {
    const pixel = getPixel(planet, size);
    const cost = pixel ? getCost(pixel, planet) : Infinity;
    if (cost < lowest) {
      best = planet;
      lowest = cost;
    }
  }
  return best;
}

/** 離指標最近的行星；都太遠時為 null */
export function findNearest<P extends ChartPlanet>(planets: P[], { x, y }: Point, size: Size) {
  return findLowest(planets, size, (pixel) => {
    const distance = Math.hypot(pixel.x - x, pixel.y - y);
    return distance <= MAX_POINTER_DISTANCE ? distance : Infinity;
  });
}

// 方向鍵移動的方向；圖的 y 軸向下
const DIRECTIONS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
// 至少移動這麼遠（像素），才不會在幾乎重疊的點之間打轉
const MIN_STEP = 1;
// 偏離方向的代價，愈大愈傾向正前方
const SIDE_COST = 3;
const EARTH = { id: "earth", starlight: 1, radius: 1 };

export function isDirectionKey(key: string): boolean {
  return key in DIRECTIONS;
}

/** 往方向鍵的方向移到相鄰的行星，沒有時為 null；目前的行星不在圖上時從地球的位置開始 */
export function findNext<P extends ChartPlanet>(
  planets: P[],
  current: ChartPlanet,
  key: string,
  size: Size,
) {
  const [dx, dy] = DIRECTIONS[key];
  const origin = getPixel(current, size) ?? getPixel(EARTH, size)!;

  return findLowest(planets, size, (pixel) => {
    const [offsetX, offsetY] = [pixel.x - origin.x, pixel.y - origin.y];
    const forward = offsetX * dx + offsetY * dy;
    const side = Math.abs(offsetX * dy) + Math.abs(offsetY * dx);
    // 方向以前方 45 度內為限，往上不會變成往旁邊
    return forward >= MIN_STEP && side <= forward ? forward + side * SIDE_COST : Infinity;
  });
}
