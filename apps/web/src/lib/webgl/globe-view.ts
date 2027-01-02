const RADIANS = Math.PI / 180;

/** 北緯與東經為正，單位為度 */
export interface GeoPoint {
  latitude: number;
  longitude: number;
}

type Vector = [number, number, number];

/** 經度換算到 -180 至 180 */
function normalizeLongitude(longitude: number): number {
  return longitude - 360 * Math.round(longitude / 360);
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** 由球心指向該地點的單位向量；x 軸通過赤道與經度 0 度，z 軸通過北極 */
export function getDirection({ latitude, longitude }: GeoPoint): Vector {
  const [lat, lon] = [latitude * RADIANS, longitude * RADIANS];
  return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
}

/** 從遠處正對 center 看球體時，畫面右方、上方與朝向觀察者的方向；北方永遠朝上 */
export function getAxes(center: GeoPoint): { right: Vector; up: Vector; toward: Vector } {
  const [lat, lon] = [center.latitude * RADIANS, center.longitude * RADIANS];
  return {
    right: [-Math.sin(lon), Math.cos(lon), 0],
    up: [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)],
    toward: getDirection(center),
  };
}

/** 地點在畫面上的位置，以球的半徑為 1、上方與右方為正；depth 為負時在背面 */
export function project(point: GeoPoint, center: GeoPoint) {
  const direction = getDirection(point);
  const { right, up, toward } = getAxes(center);
  return { x: dot(direction, right), y: dot(direction, up), depth: dot(direction, toward) };
}

/** 畫面上的位置對應的地點，球體以外為 null */
export function unproject(x: number, y: number, center: GeoPoint): GeoPoint | null {
  const squaredRadius = x * x + y * y;
  if (squaredRadius > 1) {
    return null;
  }
  const depth = Math.sqrt(1 - squaredRadius);
  const { right, up, toward } = getAxes(center);
  const direction = [0, 1, 2].map((axis) => x * right[axis] + y * up[axis] + depth * toward[axis]);
  return {
    latitude: Math.asin(Math.max(-1, Math.min(1, direction[2]))) / RADIANS,
    longitude: Math.atan2(direction[1], direction[0]) / RADIANS,
  };
}

/** 把球面往右拖曳 x、往上拖曳 y（球的半徑為 1）之後，正中央的地點 */
export function turnView({ latitude, longitude }: GeoPoint, x: number, y: number): GeoPoint {
  return {
    latitude: Math.max(-90, Math.min(90, latitude - y / RADIANS)),
    longitude: normalizeLongitude(longitude - x / RADIANS),
  };
}

/** 從 from 轉到 to 的途中；progress 為 0 至 1，經度走較短的一邊 */
export function getTurn(from: GeoPoint, to: GeoPoint, progress: number): GeoPoint {
  if (progress >= 1) {
    return to;
  }
  return {
    latitude: from.latitude + (to.latitude - from.latitude) * progress,
    longitude: normalizeLongitude(
      from.longitude + normalizeLongitude(to.longitude - from.longitude) * progress,
    ),
  };
}

/** 太陽是否在地平線以上；sun 為直射點 */
export function isDaylit(point: GeoPoint, sun: GeoPoint): boolean {
  return dot(getDirection(point), getDirection(sun)) > 0;
}

export const NO_TURN: GeoPoint = { latitude: 0, longitude: 0 };
// 太靠近極點時，左右轉動會變成原地打轉
const MAX_LATITUDE = 80;

/** 原本在 front 的鏡頭，轉動 turn（度）之後的方向 */
export const getTurnedFront = (front: GeoPoint, turn: GeoPoint): GeoPoint => ({
  latitude: Math.min(MAX_LATITUDE, Math.max(-MAX_LATITUDE, front.latitude + turn.latitude)),
  longitude: front.longitude + turn.longitude,
});

/** 再轉動 by（度）；轉到極區就不再累加，往回轉時才會立刻有反應 */
export function addTurn(front: GeoPoint, turn: GeoPoint, by: GeoPoint): GeoPoint {
  const { latitude } = getTurnedFront(front, {
    latitude: turn.latitude + by.latitude,
    longitude: 0,
  });
  return { latitude: latitude - front.latitude, longitude: turn.longitude + by.longitude };
}
