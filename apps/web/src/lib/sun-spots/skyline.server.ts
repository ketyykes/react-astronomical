import { getApparentSun, getSkylineAltitude, type Sighting, type Spot } from "./sightings.server";
import { NOTABLE_DELAY } from "./spot-format";
import type { LandmarkId } from "./sun-spots";

const MINUTE = 60_000;
// 圖的座標：1 度是 10 個單位，左右各畫 12 度
const UNITS_PER_DEGREE = 10;
const HALF_SPAN = 12;
// 分鐘；間隔再短，手機上的時刻會疊在一起
const SUN_INTERVAL = 15;
const SUN_COUNT = 3;
// 最高的太陽與天際線上方、平坦的地平線與最低的天際線下方留白（度）
const MARGIN = 1.5;

export interface FigurePoint {
  x: number;
  y: number;
}

export interface SkylineFigure {
  width: number;
  height: number;
  // 天際線以下的範圍
  terrain: string;
  // 太陽每 15 分鐘的位置，第一個是露出來（日出）或消失（日落）的那一刻
  suns: (FigurePoint & { time: number })[];
  // 被山擋住的那一段路徑，由平坦的地平線開始；沒有被擋住時為 null
  hidden: FigurePoint[] | null;
  landmarks: (FigurePoint & { id: LandmarkId })[];
  // 每 5 度一個方位
  ticks: { azimuth: number; x: number }[];
}

/** 被擋住或看得較遠，使看到太陽的時刻和平坦的地平線差多少分鐘；正值代表被擋住 */
export function getDelay({ kind }: Spot, { time, flatTime }: Sighting): number {
  return ((kind === "sunrise" ? 1 : -1) * (time - flatTime)) / MINUTE;
}

const round = (value: number) => Math.round(value * 10) / 10;

/** 從那裡看過去的天際線，以及太陽當天出現或消失的位置 */
export function getSkylineFigure(spot: Spot, sighting: Sighting): SkylineFigure {
  // 日出之後往前畫，日落之前往回畫
  const direction = spot.kind === "sunrise" ? 1 : -1;
  const isBlocked = getDelay(spot, sighting) >= NOTABLE_DELAY;
  const flat = getApparentSun(sighting.flatTime, spot);
  const center = isBlocked ? (sighting.azimuth + flat.azimuth) / 2 : sighting.azimuth;
  const left = center - HALF_SPAN;

  const suns = Array.from({ length: SUN_COUNT }, (_, index) => {
    const time = sighting.time + direction * index * SUN_INTERVAL * MINUTE;
    return { time, ...getApparentSun(time, spot) };
  });
  const samples = Array.from({ length: 2 * HALF_SPAN * 5 + 1 }, (_, index) => {
    const azimuth = left + index / 5;
    return { azimuth, altitude: getSkylineAltitude(spot, azimuth) };
  });
  const top =
    Math.max(...samples.map(({ altitude }) => altitude), ...suns.map(({ altitude }) => altitude)) +
    MARGIN;
  const bottom = Math.min(...samples.map(({ altitude }) => altitude), 0) - MARGIN;
  const toPoint = ({ azimuth, altitude }: { azimuth: number; altitude: number }): FigurePoint => ({
    x: round((azimuth - left) * UNITS_PER_DEGREE),
    y: round((top - altitude) * UNITS_PER_DEGREE),
  });
  const width = 2 * HALF_SPAN * UNITS_PER_DEGREE;
  const height = round((top - bottom) * UNITS_PER_DEGREE);

  const isInside = (azimuth: number) => azimuth > left + 1 && azimuth < left + 2 * HALF_SPAN - 1;
  const firstTick = Math.ceil(left / 5) * 5;
  return {
    width,
    height,
    terrain: `M0 ${height}L${samples
      .map(toPoint)
      .map(({ x, y }) => `${x} ${y}`)
      .join("L")}L${width} ${height}Z`,
    suns: suns.map((sun) => ({ time: sun.time, ...toPoint(sun) })),
    hidden: isBlocked ? getHiddenPath(spot, sighting).map(toPoint) : null,
    landmarks: spot.landmarks
      .filter(({ azimuth }) => isInside(azimuth))
      .map(({ id, azimuth }) => ({
        id,
        ...toPoint({ azimuth, altitude: getSkylineAltitude(spot, azimuth) }),
      })),
    ticks: Array.from({ length: 5 }, (_, index) => firstTick + index * 5)
      .filter(isInside)
      .map((azimuth) => ({ azimuth, x: round((azimuth - left) * UNITS_PER_DEGREE) })),
  };
}

/** 由平坦地平線的日出（日落）到看得到太陽為止，太陽在山後面走過的位置 */
function getHiddenPath(spot: Spot, { time, flatTime }: Sighting) {
  const steps = 8;
  return Array.from({ length: steps + 1 }, (_, index) =>
    getApparentSun(flatTime + ((time - flatTime) * index) / steps, spot),
  );
}

// 列表裡的縮圖，太陽在正中間，1 度是 5 個單位
const MINI = { width: 120, height: 44, scale: 5 };

/** 列表裡的縮圖：太陽出現或消失的地方，左右 12 度的天際線 */
export function getMiniSkyline(spot: Spot, sighting: Sighting): string {
  const toY = (altitude: number) =>
    round(MINI.height / 2 + (sighting.altitude - altitude) * MINI.scale);
  const count = 49;
  const points = Array.from({ length: count }, (_, index) => {
    const x = (index * MINI.width) / (count - 1);
    const azimuth = sighting.azimuth + (x - MINI.width / 2) / MINI.scale;
    return `${x} ${toY(getSkylineAltitude(spot, azimuth))}`;
  });
  return `M0 ${MINI.height}L${points.join("L")}L${MINI.width} ${MINI.height}Z`;
}
