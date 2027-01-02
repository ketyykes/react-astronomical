import { getSiderealAngle, type MapPoint } from "@/lib/astronomy/iss-track";
import {
  type BesselianElements,
  getAxisPoint,
  getGlobalContacts,
  getMoment,
  projectToGround,
} from "@/lib/eclipse-map/besselian";
import { getSunVector } from "@/lib/eclipse-map/sunlight-shader";
import { type GeoPoint, getDirection } from "@/lib/webgl/globe-view";
import type { SpaceCamera } from "@/lib/webgl/space-painter";

export type Vector = [number, number, number];

/** 一次日全食；longest 是全食最久的地點 */
export interface TotalEclipse {
  slug: string;
  elements: BesselianElements;
  longest: GeoPoint & { durationSeconds: number };
  place: string;
  regions: string;
  // 世界地圖上的中心線，以及年份放在哪裡
  track: string;
  yearAt: MapPoint;
}

const DEGREE = Math.PI / 180;
const HOUR = 3_600_000;
const EARTH_RADIUS_KM = 6378.137;

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const mix = (a: number, b: number, ratio: number) => a + (b - a) * ratio;
/** 依比重相加後取單位長度 */
function blend(parts: [Vector, number][]): Vector {
  const sum = [0, 1, 2].map((axis) =>
    parts.reduce((total, [vector, weight]) => total + vector[axis] * weight, 0),
  ) as Vector;
  const length = Math.hypot(...sum) || 1;
  return sum.map((value) => value / length) as Vector;
}

/** 沿著大圓由 from 轉到 to */
function turnTo(from: Vector, to: Vector, ratio: number): Vector {
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(from, to))));
  if (angle < 1e-4) return to;
  // 剛好在正對面時沒有最短的路，借一個方向繞過去
  if (angle > Math.PI - 0.01)
    return turnTo(
      from,
      blend([
        [to, 1],
        [[0.3, 0.2, 0.9], 0.05],
      ]),
      ratio,
    );
  return blend([
    [from, Math.sin((1 - ratio) * angle)],
    [to, Math.sin(ratio * angle)],
  ]);
}

/** 把一組（看的地方、畫面上方）轉成另一組的轉軸與角度；兩者一起轉，途中才不會突然打轉 */
function getTurnBetween(from: [Vector, Vector], to: [Vector, Vector]) {
  const before = [...from, cross(...from)];
  const after = [...to, cross(...to)];
  const cell = (row: number, column: number) =>
    after.reduce((sum, axis, index) => sum + axis[row] * before[index][column], 0);
  const trace = cell(0, 0) + cell(1, 1) + cell(2, 2);
  // 這個對稱矩陣的每一行都與轉軸平行，取最長的一行，轉半圈時也算得出來
  const columns = [0, 1, 2].map(
    (column) =>
      [0, 1, 2].map(
        (row) => cell(row, column) + cell(column, row) + (row === column ? 1 - trace : 0),
      ) as Vector,
  );
  const axis = blend([
    [columns.reduce((best, next) => (dot(next, next) > dot(best, best) ? next : best)), 1],
  ]);
  const side: Vector = [cell(2, 1) - cell(1, 2), cell(0, 2) - cell(2, 0), cell(1, 0) - cell(0, 1)];
  const angle = Math.acos(Math.max(-1, Math.min(1, (trace - 1) / 2)));
  return { axis, angle: dot(axis, side) < 0 ? -angle : angle };
}

const rotate = (vector: Vector, axis: Vector, angle: number): Vector =>
  blend([
    [vector, Math.cos(angle)],
    [cross(axis, vector), Math.sin(angle)],
    [axis, dot(axis, vector) * (1 - Math.cos(angle))],
  ]);

// --- 月影與全食帶 ---

/** 全球看得到全食的起訖，以離食甚的小時數表示 */
export function getSpan(elements: BesselianElements) {
  const peak = Date.parse(elements.peak);
  const { begin, end } = getGlobalContacts(elements, true).central!;
  return { begin: (begin - peak) / HOUR, end: (end - peak) / HOUR };
}

export const getHours = ({ elements }: TotalEclipse, progress: number) => {
  const { begin, end } = getSpan(elements);
  return mix(begin, end, progress);
};

/** 月影在地面的時速（公里）；在地球邊緣斜斜掠過、快到沒有意義時為 null */
export function getShadowSpeed(elements: BesselianElements, hours: number): number | null {
  const step = 0.5 / 60;
  const points = [hours - step, hours + step].map((at) => getAxisPoint(elements, at));
  if (points.some(({ isOnEarth }) => !isOnEarth)) return null;
  const [from, to] = points.map(getDirection);
  const speed = (Math.acos(Math.min(1, dot(from, to))) * EARTH_RADIUS_KM) / (2 * step);
  return speed > 15_000 ? null : speed;
}

/** 全食帶的兩側，由日出的一端排到日落的一端 */
export function getBand(elements: BesselianElements, steps: number) {
  const { begin, end } = getSpan(elements);
  return Array.from({ length: steps + 1 }, (_, index) => {
    const hours = mix(begin, end, index / steps);
    const moment = getMoment(elements, hours);
    const later = getMoment(elements, hours + 0.01);
    const turned = later.mu - moment.mu;
    const [left, right] = [1, -1].map((side) => {
      let [x, y] = [moment.x, moment.y];
      let point = projectToGround(moment, x, y);
      // 影子的大小與地面隨地球自轉的移動都依那一側的位置而定，迭代幾次即收斂
      for (let step = 0; step < 6; step += 1) {
        // 月影相對於那裡的地面往哪個方向走
        const speedX = later.x - moment.x - turned * (point.zeta * moment.cosD - y * moment.sinD);
        const speedY = later.y - moment.y - turned * x * moment.sinD;
        const reach =
          (side * Math.abs(moment.l2 - point.zeta * elements.tanF2)) / Math.hypot(speedX, speedY);
        [x, y] = [moment.x - reach * speedY, moment.y + reach * speedX];
        point = projectToGround(moment, x, y);
      }
      return point;
    });
    return { hours, left, right };
  });
}

// --- 鏡頭 ---

/** 訪客轉動的角度（度）：繞著月影轉，以及看得多斜 */
export interface Turn {
  heading: number;
  tilt: number;
}
export const NO_TURN: Turn = { heading: 0, tilt: 0 };
const TILT = 34;
const MAX_TILT = 62;
// 鏡頭離月影多遠（地球半徑）；換下一次時再拉遠
const DISTANCE = 1.55;
const FLIGHT_RISE = 3;
// 垂直方向的視角；直的畫面要看得寬一點
const FIELD = 40;

/** 鏡頭與太陽的位置，都用隨地球轉動的座標；兩個姿勢可以混合，換下一次時才不會跳 */
export interface Pose {
  // 看著地面的哪裡，以及畫面上方的方向
  target: Vector;
  ahead: Vector;
  tilt: number;
  distance: number;
  sun: Vector;
  // 恆星時（度）
  spin: number;
}

// 取前後幾分鐘的平均，影子在地球邊緣飛快移動時鏡頭才不會甩動
const SMOOTHING = [-0.16, -0.08, 0, 0.08, 0.16];

/** 跟著月影時的姿勢；hours 是離食甚的小時數 */
export function getPose({ elements, longest }: TotalEclipse, hours: number, turn: Turn): Pose {
  const { begin, end } = getSpan(elements);
  const shadow = blend(
    SMOOTHING.map((offset) => {
      const at = Math.min(end, Math.max(begin, hours + offset));
      return [getDirection(getAxisPoint(elements, at)), 1];
    }),
  );
  const middle = getDirection(longest);
  const target = blend([
    [shadow, 0.72],
    [middle, 0.28],
  ]);
  // 以最久地點的北方為準，經過極區時畫面才不會打轉
  const [latitude, longitude] = [longest.latitude * DEGREE, longest.longitude * DEGREE];
  const north: Vector = [
    -Math.sin(latitude) * Math.cos(longitude),
    -Math.sin(latitude) * Math.sin(longitude),
    Math.cos(latitude),
  ];
  const level = blend([
    [north, 1],
    [target, -dot(north, target)],
  ]);
  const heading = turn.heading * DEGREE;
  return {
    target,
    ahead: blend([
      [level, Math.cos(heading)],
      [cross(level, target), Math.sin(heading)],
    ]),
    tilt: TILT + turn.tilt,
    distance: DISTANCE,
    sun: getSunVector(getMoment(elements, hours)),
    spin: getSiderealAngle(Date.parse(elements.peak) + hours * HOUR) % 360,
  };
}

/** 換下一次的途中：先拉遠再靠近，地球、太陽與星空一起轉過去 */
export function blendPoses(from: Pose, to: Pose, ratio: number): Pose {
  const { axis, angle } = getTurnBetween([from.target, from.ahead], [to.target, to.ahead]);
  const around = ((((to.spin - from.spin) % 360) + 540) % 360) - 180;
  return {
    target: rotate(from.target, axis, angle * ratio),
    ahead: rotate(from.ahead, axis, angle * ratio),
    // 拉遠時由正上方看，整個地球才在畫面中央
    tilt: mix(from.tilt, to.tilt, ratio) * (1 - Math.sin(Math.PI * ratio)),
    distance: mix(from.distance, to.distance, ratio) + FLIGHT_RISE * Math.sin(Math.PI * ratio),
    sun: turnTo(from.sun, to.sun, ratio),
    spin: from.spin + around * ratio,
  };
}

/** 以地球中心為原點、地球半徑為單位，隨地球轉動的鏡頭 */
export function getCamera({ target, ahead, tilt, distance }: Pose, aspect: number): SpaceCamera {
  const [cos, sin] = [Math.cos(tilt * DEGREE), Math.sin(tilt * DEGREE)];
  const toward = target.map((value, axis) => value * cos - ahead[axis] * sin) as Vector;
  const right = cross(ahead, target);
  return {
    axes: [...right, ...cross(toward, right), ...toward],
    position: target.map((value, axis) => value + distance * toward[axis]) as Vector,
    field: aspect < 1 ? FIELD * 1.15 : FIELD,
    center: [0, 0],
  };
}

/** 再轉動一些（度）；太斜或轉過頭頂時停住 */
export const addTurn = ({ heading, tilt }: Turn, by: Turn): Turn => ({
  heading: (heading + by.heading) % 360,
  tilt: Math.min(MAX_TILT - TILT, Math.max(-TILT, tilt + by.tilt)),
});
