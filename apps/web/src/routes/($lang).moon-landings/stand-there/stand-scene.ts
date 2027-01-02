import { getAxes, getDirection, type Look, SUN_RADIUS, type Vector } from "@/lib/live-surface/view";

/** 月球上由日出到下一次日出（天） */
export const LUNAR_DAY_DAYS = 29.53;

/** 一個月球日裡地球與太陽的位置；與登陸地點無關 */
export interface LunarDay {
  // 起始的時刻（毫秒）
  start: number;
  // 月球北極的赤經與赤緯、起始時本初子午線的角度與每天轉幾度
  pole: [ra: number, dec: number];
  spin: number;
  spinRate: number;
  // 每天一點：地球在頭頂的緯度、經度與距離（地球半徑），太陽在頭頂的緯度與經度
  points: number[][];
}

export interface Site {
  latitude: number;
  longitude: number;
}

/** 從登陸地點看到的天空；方位由北往東算 */
export interface StandView {
  earth: Look;
  sun: Look;
  // 地球朝月球的一面被太陽照亮的比例（0–1）
  lit: number;
  // 鏡頭相對於地球中心的位置（地球半徑，赤道座標）與太陽的方向
  position: Vector;
  toSun: Vector;
  // 當地的東、北、上，換成赤道座標
  basis: [Vector, Vector, Vector];
}

const DEGREE = Math.PI / 180;
const DAY = 86_400_000;
const MOON_RADIUS = 1737.4 / 6378.137;

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a: number, b: number, ratio: number) => a + (b - a) * ratio;
const mixAngle = (a: number, b: number, ratio: number) =>
  a + ((((b - a) % 360) + 540) % 360) * ratio - 180 * ratio;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function toVector(latitude: number, longitude: number): Vector {
  const [b, l] = [latitude * DEGREE, longitude * DEGREE];
  return [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)];
}

export function getStandView(day: LunarDay, site: Site, days: number): StandView {
  const index = Math.min(day.points.length - 2, Math.floor(days));
  const [from, to] = [day.points[index], day.points[index + 1]];
  const ratio = days - index;
  const at = (column: number, blend = mix) => blend(from[column], to[column], ratio);
  const toEarth = toVector(at(0), at(1, mixAngle));
  const sunFixed = toVector(at(3), at(4, mixAngle));

  const up = toVector(site.latitude, site.longitude);
  const east: Vector = [-Math.sin(site.longitude * DEGREE), Math.cos(site.longitude * DEGREE), 0];
  const north = toVector(site.latitude + 90, site.longitude);
  const local = [east, north, up] as const;
  // 站在月面上，不是月球中心
  const earthFixed = toEarth.map((value, axis) => value * at(2) - up[axis] * MOON_RADIUS) as Vector;
  const getLook = (direction: Vector): Look => {
    const [x, y, z] = local.map((axis) => dot(axis, direction));
    return {
      azimuth: (Math.atan2(x, y) / DEGREE + 360) % 360,
      altitude: Math.atan2(z, Math.hypot(x, y)) / DEGREE,
    };
  };

  // 月面座標的三個軸在赤道座標中的方向
  const [ra, dec] = day.pole;
  const turned = (day.spin + day.spinRate * days) * DEGREE;
  const pole = toVector(dec, ra);
  const node: Vector = [-Math.sin(ra * DEGREE), Math.cos(ra * DEGREE), 0];
  const side: Vector = [
    pole[1] * node[2] - pole[2] * node[1],
    pole[2] * node[0] - pole[0] * node[2],
    pole[0] * node[1] - pole[1] * node[0],
  ];
  const prime = node.map((value, axis) => value * Math.cos(turned) + side[axis] * Math.sin(turned));
  const quarter = side.map(
    (value, axis) => value * Math.cos(turned) - node[axis] * Math.sin(turned),
  );
  const toEquator = ([x, y, z]: Vector) =>
    pole.map((value, axis) => x * prime[axis] + y * quarter[axis] + z * value) as Vector;

  return {
    earth: getLook(earthFixed),
    sun: getLook(sunFixed),
    lit: (1 - dot(toEarth, sunFixed)) / 2,
    position: toEquator(earthFixed).map((value) => -value) as Vector,
    toSun: toEquator(sunFixed),
    basis: [toEquator(east), toEquator(north), toEquator(up)],
  };
}

export const getTime = (day: LunarDay, days: number) => new Date(day.start + days * DAY);

// --- 鏡頭 ---

/** 看的方向與垂直方向的視角（度） */
export interface StandCamera extends Look {
  field: number;
}

// 拉近看地球時，地球約占畫面高度的四成
const NEAR_FIELD = 4.5;
const MAX_LOOK = 88;
const MIN_LOOK = -12;
/** 示意的遠山約這麼高（度）；天體比這還低時多半被擋住 */
export const HILL_HEIGHT = 3;

/**
 * 看四周：地球不太高時和月面一起放進畫面，接近頭頂時只看月面；背面朝東，看得到日出。
 * 以地球平均的位置（月面座標的原點）為準，時刻改變時鏡頭不動
 */
export function getWideCamera({ latitude, longitude }: Site): StandCamera {
  const [b, l] = [latitude * DEGREE, longitude * DEGREE];
  const height = Math.asin(Math.cos(b) * Math.cos(l)) / DEGREE;
  if (height < 0) return { azimuth: 90, altitude: 10, field: 60 };
  const azimuth = (Math.atan2(-Math.sin(l), -Math.sin(b) * Math.cos(l)) / DEGREE + 360) % 360;
  if (height <= 40) return { azimuth, altitude: Math.max(8, height - 18), field: 64 };
  if (height <= 67) return { azimuth, altitude: height - 27.5, field: 88 };
  return { azimuth, altitude: 12, field: 60 };
}

export const getNearCamera = ({ earth }: StandView): StandCamera => ({
  ...earth,
  field: NEAR_FIELD,
});

/** 由一個鏡頭變到另一個；視角依比例變化，拉近的速度看起來才平均 */
export function blendCameras(from: StandCamera, to: StandCamera, ratio: number): StandCamera {
  const field = from.field * (to.field / from.field) ** ratio;
  // 轉頭跟著畫面能看到的範圍走：拉得愈近轉得愈慢，地球才不會一下子離開畫面
  const [start, end, now] = [from.field, to.field, field].map((value) =>
    Math.tan((value / 2) * DEGREE),
  );
  const turned = Math.abs(end - start) < 1e-4 ? ratio : (now - start) / (end - start);
  return {
    azimuth: (mixAngle(from.azimuth, to.azimuth, turned) + 360) % 360,
    altitude: mix(from.altitude, to.altitude, turned),
    field,
  };
}

/** 轉頭（弧度）；拉近時轉得慢 */
export function turnCamera(camera: StandCamera, yaw: number, pitch: number): StandCamera {
  const scale = camera.field / 60 / DEGREE;
  return {
    ...camera,
    azimuth: (camera.azimuth + yaw * scale + 360) % 360,
    // 天體幾乎在頭頂時，鏡頭本來就比極限高
    altitude: clamp(camera.altitude + pitch * scale, MIN_LOOK, Math.max(MAX_LOOK, camera.altitude)),
  };
}

/** 焦距（CSS 像素） */
export const getFocal = (field: number, height: number) =>
  height / 2 / Math.tan((field / 2) * DEGREE);

/** 方向在畫面上的位置（CSS 像素，由左上角起算）；在背後時為 null */
export function projectLook(target: Look, camera: StandCamera, width: number, height: number) {
  const direction = getDirection(target);
  const axes = getAxes(camera);
  const [x, y, z] = [0, 3, 6].map((start) =>
    direction.reduce((sum, value, axis) => sum + value * axes[start + axis], 0),
  );
  if (z > -0.05) return null;
  const focal = getFocal(camera.field, height);
  return { x: width / 2 + (x / -z) * focal, y: height / 2 - (y / -z) * focal };
}

/** 地球亮的一側朝向畫面的哪裡（度）：由正上方順時針算 */
export function getBrightSide({ earth, sun }: StandView): number {
  const axes = getAxes(earth);
  const direction = getDirection(sun);
  const [x, y] = [0, 3].map((start) =>
    direction.reduce((sum, value, axis) => sum + value * axes[start + axis], 0),
  );
  return Math.atan2(x, y) / DEGREE;
}

// --- 光 ---

const smooth = (from: number, to: number, value: number) => {
  const ratio = clamp((value - from) / (to - from), 0, 1);
  return ratio * ratio * (3 - 2 * ratio);
};
const SUNLIGHT: Vector = [1, 0.97, 0.92];
const EARTHLIGHT: Vector = [0.62, 0.78, 1];
// 月食時只有穿過地球大氣的紅光照到月面
const ECLIPSE_LIGHT: Vector = [1, 0.42, 0.25];

/** 太陽露出多少，0 是完全被地球遮住；以寬度計算 */
export function getShownSun({ position, toSun }: StandView): number {
  const distance = Math.hypot(...position);
  // position 是由地球指向鏡頭，所以反過來才是地球的方向
  const apart = Math.acos(clamp(-dot(position, toSun) / distance, -1, 1)) / DEGREE;
  const earthRadius = Math.asin(1 / distance) / DEGREE;
  return clamp((apart - earthRadius + SUN_RADIUS) / (2 * SUN_RADIUS), 0, 1);
}

/** 地球在暗的天空裡非常亮：看四周時調亮，拉近看細節時才是平常的亮度 */
export const getEarthGain = ({ field }: StandCamera) => 1.2 + 3.3 * smooth(NEAR_FIELD, 50, field);

/** 照亮月面的光：白天是太陽，晚上是地球，都沒有時只剩輪廓 */
export function getGroundLight(view: StandView): {
  from: Look;
  color: Vector;
  exposure: number;
  radius: number;
} {
  const { earth, sun, lit } = view;
  const day = smooth(-SUN_RADIUS, 1.5, sun.altitude);
  if (day > 0) {
    const shown = getShownSun(view);
    return {
      from: sun,
      color: SUNLIGHT.map((value, index) => mix(ECLIPSE_LIGHT[index], value, shown)) as Vector,
      exposure: 0.05 + 1.25 * day * (0.15 + 0.85 * shown),
      radius: SUN_RADIUS,
    };
  }
  const level = smooth(0, 6, earth.altitude) * smooth(-SUN_RADIUS, -4, sun.altitude) * lit;
  return {
    from: earth.altitude > 0 ? earth : { azimuth: earth.azimuth, altitude: 1 },
    color: EARTHLIGHT,
    exposure: 0.02 + 0.3 * level,
    radius: 1,
  };
}
