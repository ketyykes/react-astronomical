import { getSiderealAngle } from "@/lib/astronomy/iss-track";
import { getAxes, getDirection, type GeoPoint } from "@/lib/webgl/globe-view";

import track from "./flyby-track.json";

export type Vector = [number, number, number];

const DEGREE = Math.PI / 180;
const MINUTE = 60_000;
/** 赤道半徑（公里） */
export const EARTH_RADIUS = 6378.137;
/** 同步衛星離地球中心的距離（公里） */
export const GEOSTATIONARY_RADIUS = 42_164;
/** 最接近的時刻：2029-04-13 21:45（世界時） */
export const CLOSEST_TIME = Date.parse("2029-04-13T21:45:00Z");
/** 可以看最接近前後各幾分鐘 */
export const SPAN_MINUTES = 360;
// 太陽的方向（ICRF 赤道座標），這 12 小時只移動 0.5 度；取自 JPL Horizons，最接近的時刻
export const SUN: Vector = [0.91471, 0.37079, 0.16072];

/** 兩筆之間以位置與速度內插（公里、公里／秒） */
function interpolate(name: "apophis" | "moon", time: number): { at: Vector; speed: Vector } {
  const { minutes, states } = track[name];
  const passed = (time - Date.parse(track.start)) / MINUTE / minutes;
  const index = Math.min(states.length - 2, Math.max(0, Math.floor(passed)));
  const ratio = passed - index;
  const seconds = minutes * 60;
  const [from, to] = [states[index], states[index + 1]];
  const at = [0, 1, 2].map((axis) => {
    const start = from[axis];
    const end = to[axis];
    const leave = from[axis + 3] * seconds;
    const arrive = to[axis + 3] * seconds;
    return (
      start +
      ratio * leave +
      ratio ** 2 * (3 * (end - start) - 2 * leave - arrive) +
      ratio ** 3 * (2 * (start - end) + leave + arrive)
    );
  });
  const speed = [3, 4, 5].map((axis) => from[axis] + ratio * (to[axis] - from[axis]));
  return { at: at as Vector, speed: speed as Vector };
}

export const getMoonPosition = (time: number): Vector => interpolate("moon", time).at;
export const getApophisPosition = (time: number): Vector => interpolate("apophis", time).at;

/** 離地面的高度（公里）與相對於地球的速度（公里／秒） */
export function getFlyby(time: number) {
  const { at, speed } = interpolate("apophis", time);
  const distance = Math.hypot(...at);
  return {
    height: distance - EARTH_RADIUS,
    speed: Math.hypot(...speed),
    isInsideOrbit: distance < GEOSTATIONARY_RADIUS,
  };
}

/** 跟著阿波菲斯飛，或從遠處看整段軌跡 */
export type ViewMode = "ride" | "far";

/** 從地球中心往外看的方向：經度是赤經、緯度是赤緯（度） */
const toSkyPoint = ([x, y, z]: Vector): GeoPoint => ({
  latitude: Math.atan2(z, Math.hypot(x, y)) / DEGREE,
  longitude: Math.atan2(y, x) / DEGREE,
});

// 從遠處看的鏡頭：離地球中心幾個地球半徑、垂直方向的視角，以及方向。
// 方向大致正對軌道面、偏向太陽的一側，地球有一半以上是亮的
const FAR_DISTANCE = 40;
const FAR_FIELD = 26;
const FAR_POINT: GeoPoint = { latitude: 38, longitude: -48 };
// 窄螢幕從遠處看時，垂直方向的視角要隨寬度加大，按「前 3 小時」到「後 3 小時」時阿波菲斯才都在畫面裡；
// 飛過來的路徑比離開的長，所以地球往左移一點
const FAR_HALF_WIDTH = 0.27;
const FAR_SHIFT = -0.17;
const RIDE_FIELD = 36;
const MAX_LATITUDE = 80;
// 寬螢幕的畫面至少是 640 × 448，比它窄的改用窄螢幕的構圖，和靜態圖換圖的時機相同
const WIDE_ASPECT = 640 / 448;

export interface Camera {
  // 畫面右方、上方與朝向鏡頭的方向（ICRF 赤道座標），依序排成 9 個數字
  axes: number[];
  // 離地球中心的位置，單位是地球半徑
  position: Vector;
  // 垂直方向的視角（度）
  field: number;
  // 地球中心在畫面上的位置（裁切空間）
  center: [number, number];
}

/** 訪客還沒轉動時，從地球中心看鏡頭在哪個方向 */
const getFront = (mode: ViewMode, time: number): GeoPoint =>
  mode === "ride" ? toSkyPoint(getApophisPosition(time)) : FAR_POINT;

/** 加上訪客轉動的角度（度）；轉到極區就不再累加，往回轉時才會立刻有反應 */
export function addTurn(mode: ViewMode, time: number, turn: GeoPoint, by: GeoPoint): GeoPoint {
  const front = getFront(mode, time).latitude;
  const latitude = front + turn.latitude + by.latitude;
  return {
    latitude: Math.min(MAX_LATITUDE, Math.max(-MAX_LATITUDE, latitude)) - front,
    longitude: turn.longitude + by.longitude,
  };
}

/** 沒有轉動時鏡頭朝著地球；turn 是訪客轉動的角度 */
export function getCamera(mode: ViewMode, time: number, turn: GeoPoint, aspect: number): Camera {
  const isWide = aspect >= WIDE_ASPECT;
  const base = getFront(mode, time);
  const { right, up, toward } = getAxes({
    latitude: Math.min(MAX_LATITUDE, Math.max(-MAX_LATITUDE, base.latitude + turn.latitude)),
    longitude: base.longitude + turn.longitude,
  });
  const axes = [right, up, toward].flat();
  if (mode === "far") {
    const position = toward.map((value) => value * FAR_DISTANCE) as Vector;
    const field = Math.max(FAR_FIELD, (2 * Math.atan(FAR_HALF_WIDTH / aspect)) / DEGREE);
    return { axes, position, field, center: isWide ? [0, 0] : [FAR_SHIFT, 0] };
  }
  return {
    axes,
    position: getApophisPosition(time).map((value) => value / EARTH_RADIUS) as Vector,
    field: RIDE_FIELD,
    // 石頭在左下方，地球偏右上；窄螢幕左右的空間少，改成上下錯開。
    // 左右的距離跟著高度算，寬度改變時才和靜態圖對得上
    center: isWide ? [0.54 / aspect, 0.06] : [0.21 / aspect, 0.24],
  };
}

/** 跟著飛時石頭在畫面上的位置（裁切空間）與大小 */
export const getRockPlace = (aspect: number) =>
  aspect >= WIDE_ASPECT
    ? { center: [-0.9 / aspect, -0.22], scale: 1 }
    : { center: [-0.325 / aspect, -0.42], scale: 0.78 };

// 自轉一圈 30.6 小時，方向和地球相反；轉軸指向黃經 250 度、黃緯 −75 度（Pravec 等人，2014）。
// 它還會緩慢搖晃，這裡只算自轉；一開始朝哪一面沒有觀測資料，是示意
const SPIN_PERIOD = 30.6 * 60 * MINUTE;
const SPIN_START = 3.5;
const SPIN_AXIS = (() => {
  const [x, y, z] = getDirection({ latitude: -75, longitude: 250 });
  const tilt = 23.439 * DEGREE;
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  return toSkyPoint([x, cos * y - sin * z, sin * y + cos * z]);
})();

/** 石頭的長軸、短軸與自轉軸（ICRF 赤道座標），依序排成 9 個數字 */
export function getRockSpin(time: number): number[] {
  const { right, up, toward } = getAxes(SPIN_AXIS);
  const angle = ((time - CLOSEST_TIME) / SPIN_PERIOD) * 2 * Math.PI + SPIN_START;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [
    right.map((value, axis) => cos * value + sin * up[axis]),
    right.map((value, axis) => cos * up[axis] - sin * value),
    toward,
  ].flat();
}

/** 位置（公里）投影到畫面上（裁切空間）；在鏡頭後面時為 null */
export function project(
  point: Vector,
  { axes, position, field, center }: Camera,
  aspect: number,
): { x: number; y: number; depth: number } | null {
  const away = point.map((value, axis) => value / EARTH_RADIUS - position[axis]);
  const [x, y, z] = [0, 3, 6].map(
    (start) => away[0] * axes[start] + away[1] * axes[start + 1] + away[2] * axes[start + 2],
  );
  if (z > -1e-6) return null;
  const focal = 1 / Math.tan((field / 2) * DEGREE);
  return {
    x: center[0] + ((x / -z) * focal) / aspect,
    y: center[1] + (y / -z) * focal,
    depth: -z,
  };
}

/** 從鏡頭看，這個位置（公里）是否被地球擋住 */
export function isBehindEarth(point: Vector, { position }: Camera): boolean {
  const away = point.map((value, axis) => value / EARTH_RADIUS - position[axis]);
  const length = Math.hypot(...away);
  const along = -position.reduce((sum, value, axis) => sum + (value * away[axis]) / length, 0);
  const distance = Math.hypot(...position);
  return along > 0 && along < length && distance ** 2 - along ** 2 < 1;
}

/** 隨地球轉動的座標：把赤道座標往西轉恆星時 */
export function toEarthFixed([x, y, z]: Vector, time: number): Vector {
  const angle = getSiderealAngle(time) * DEGREE;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [cos * x + sin * y, cos * y - sin * x, z];
}

/** 從鏡頭的位置正對地球時的三個方向（赤道座標） */
export function getEarthAxes(position: Vector) {
  const { right, up, toward } = getAxes(toSkyPoint(position));
  return [right, up, toward] as [Vector, Vector, Vector];
}

/** 播放時每秒過幾分鐘：愈近愈慢，才看得清楚 */
export function getPlayRate(time: number): number {
  return (Math.hypot(...getApophisPosition(time)) / 38_011) * 14;
}

/** 從遠處看時的兩條線：阿波菲斯的路徑，以及同步衛星高度的圓圈（公里） */
export function getPath(stepMinutes = 6): { time: number; at: Vector }[] {
  return Array.from({ length: (SPAN_MINUTES * 2) / stepMinutes + 1 }, (_, index) => {
    const time = CLOSEST_TIME + (index * stepMinutes - SPAN_MINUTES) * MINUTE;
    return { time, at: getApophisPosition(time) };
  });
}

export function getRingPoints(count = 180): Vector[] {
  return Array.from({ length: count + 1 }, (_, index) => {
    const direction = getDirection({ latitude: 0, longitude: (index / count) * 360 });
    return direction.map((value) => value * GEOSTATIONARY_RADIUS) as Vector;
  });
}
