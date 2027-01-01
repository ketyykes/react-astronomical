import type { GeoPoint } from "@/lib/webgl/globe-view";
import { getAxes, getDirection } from "@/lib/webgl/globe-view";

import type { MarsPlace } from "../mars-places";

const RADIANS = Math.PI / 180;

/** 鏡頭：看著哪裡、離地面多遠（火星半徑）、從正上方放低多少、面向哪個方位（度，北為 0、東為 90） */
export interface Pose extends GeoPoint {
  distance: number;
  pitch: number;
  heading: number;
}

type Vector = [number, number, number];

// 整顆火星時，鏡頭離中心這麼多個半徑；靜態的圖也是從這個距離畫的
export const FAR_CENTER_DISTANCE = 4.5;
const MAX_PITCH = 78;
// 整顆火星時往南北最多轉到這裡
const MAX_LATITUDE = 75;

/** 正對著某個地點看整顆火星 */
export function getFarPose({ latitude, longitude }: GeoPoint): Pose {
  return { latitude, longitude, distance: FAR_CENTER_DISTANCE - 1, pitch: 0, heading: 0 };
}

/** 靜態的圖：水手號峽谷那一面 */
export const PHOTO_POSE = getFarPose({ latitude: 8, longitude: -72 });

export const PLACE_POSES: Record<MarsPlace, Pose> = {
  olympus: { latitude: 18.2, longitude: -133.4, distance: 0.34, pitch: 62, heading: 20 },
  valles: { latitude: -11, longitude: -68, distance: 0.42, pitch: 60, heading: -78 },
  gale: { latitude: -5.1, longitude: 137.8, distance: 0.09, pitch: 56, heading: 160 },
  hellas: { latitude: -42, longitude: 70, distance: 1.15, pitch: 22, heading: 0 },
  northCap: { latitude: 84, longitude: -40, distance: 0.75, pitch: 42, heading: 0 },
};

/** 轉動鏡頭（弧度，見 useTurnDrag）：整顆時轉動火星；靠近時繞著那個地方，近處的地面跟著指標走 */
export function turnPose(pose: Pose, isNear: boolean, yaw: number, pitch: number): Pose {
  if (isNear) {
    return {
      ...pose,
      heading: pose.heading - yaw / RADIANS,
      pitch: Math.min(MAX_PITCH, Math.max(0, pose.pitch - pitch / RADIANS)),
    };
  }
  const latitude = pose.latitude + pitch / RADIANS;
  return {
    ...pose,
    longitude: pose.longitude + yaw / RADIANS,
    latitude: Math.min(MAX_LATITUDE, Math.max(-MAX_LATITUDE, latitude)),
  };
}

/** 畫面上的焦距（像素），讓整顆火星的半徑剛好是 radius */
export function getFocalLength(radius: number): number {
  return radius * Math.sqrt(FAR_CENTER_DISTANCE ** 2 - 1);
}

const mix = (from: number, to: number, ratio: number) => from + (to - from) * ratio;
const mixAngle = (from: number, to: number, ratio: number) =>
  from + (((((to - from) % 360) + 540) % 360) - 180) * ratio;

/** 兩個地點隔多遠（度） */
function getAngle(from: GeoPoint, to: GeoPoint): number {
  const [a, b] = [getDirection(from), getDirection(to)];
  return Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) / RADIANS;
}

/** 兩個鏡頭之間；先轉過去再靠近，離開時相反，途中才不會貼著地面飛 */
export function mixPose(from: Pose, to: Pose, ratio: number): Pose {
  const isApproaching = to.distance < from.distance;
  const turn = isApproaching ? 1 - (1 - ratio) ** 2 : ratio ** 1.6;
  const close = isApproaching ? ratio ** 1.6 : 1 - (1 - ratio) ** 2;
  // 從一個地方飛到另一個地方，中間先拉高；就在附近時不必
  const isHop = from.distance < 2 && to.distance < 2;
  const climb = Math.min(1, getAngle(from, to) / 30);
  const arc = isHop ? 4 * ratio * (1 - ratio) * climb : 0;
  const distance = Math.exp(mix(Math.log(from.distance), Math.log(to.distance), close));
  return {
    latitude: mix(from.latitude, to.latitude, turn),
    longitude: mixAngle(from.longitude, to.longitude, turn),
    distance: distance + arc * 1.8,
    pitch: mix(from.pitch, to.pitch, close) * (1 - arc * 0.7),
    heading: mixAngle(from.heading, to.heading, close),
  };
}

/** 靠近的程度：整顆火星時是 0，貼近地面時是 1 */
export function getNearness({ distance }: Pose): number {
  const value = Math.min(1, Math.max(0, (2.6 - distance) / 1.4));
  return value * value * (3 - 2 * value);
}

/** 鏡頭的位置與畫面右方、上方、前方 */
export function getCamera({ latitude, longitude, distance, pitch, heading }: Pose) {
  const { right: east, up: north, toward: up } = getAxes({ latitude, longitude });
  const [p, h] = [pitch * RADIANS, heading * RADIANS];
  const combine = (...parts: [number, Vector][]) =>
    [0, 1, 2].map((axis) =>
      parts.reduce((sum, [amount, vector]) => sum + amount * vector[axis], 0),
    ) as Vector;

  const ahead = combine([Math.cos(h), north], [Math.sin(h), east]);
  return {
    position: combine([1 + distance * Math.cos(p), up], [-distance * Math.sin(p), ahead]),
    right: combine([Math.cos(h), east], [-Math.sin(h), north]),
    up: combine([Math.sin(p), up], [Math.cos(p), ahead]),
    forward: combine([-Math.cos(p), up], [Math.sin(p), ahead]),
  };
}

/** 靠近看時的陽光：從畫面左後方斜斜照過來，起伏才看得清楚 */
export function getStudioSun({ latitude, longitude, heading, distance }: Pose): Vector {
  const { right: east, up: north, toward: up } = getAxes({ latitude, longitude });
  const [azimuth, altitude] = [(heading - 75) * RADIANS, (distance > 1 ? 16 : 24) * RADIANS];
  return [0, 1, 2].map(
    (axis) =>
      Math.sin(altitude) * up[axis] +
      Math.cos(altitude) * (Math.cos(azimuth) * north[axis] + Math.sin(azimuth) * east[axis]),
  ) as Vector;
}
