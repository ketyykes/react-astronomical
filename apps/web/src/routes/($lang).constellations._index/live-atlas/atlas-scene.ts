import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";

import { FIGURES, getArtOwner, toDirection, type Vector } from "./atlas-figures";

const DEGREE = Math.PI / 180;
// 短邊的視角（度）：小星座也留一點周圍的天空，大星座不會塞滿
const MIN_FIELD = 34;
const MAX_FIELD = 74;
// 再靠近天極，左右轉動會變成原地打轉
const MAX_DEC = 86;
// 換星座花幾秒：基本的時間，以及每轉一度再加多少
const FLIGHT_SECONDS = 0.9;
const SECONDS_PER_DEGREE = 0.016;
// 播放時每個星座停幾秒
const REST_SECONDS = 3.6;

/** 正在看的地方；ra、dec 與 field 的單位是度 */
export interface AtlasView {
  ra: number;
  dec: number;
  field: number;
}

export interface Atlas {
  view: AtlasView;
  // 突顯的星座；換星座時一開始就是目的地
  current: IauConstellationId;
  // 正由 from 移到 current，已經過了幾秒
  flight: { from: AtlasView; seconds: number } | null;
  // 停在目前的星座幾秒了
  rested: number;
}

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const getAngle = (a: Vector, b: Vector) => Math.acos(Math.min(1, Math.max(-1, dot(a, b)))) / DEGREE;

function toView([x, y, z]: Vector, field: number): AtlasView {
  return {
    ra: (Math.atan2(y, x) / DEGREE + 360) % 360,
    dec: Math.min(MAX_DEC, Math.max(-MAX_DEC, Math.atan2(z, Math.hypot(x, y)) / DEGREE)),
    field,
  };
}

/** 看的方向 */
export const getForward = ({ ra, dec }: AtlasView): Vector => toDirection(ra, dec);

/** 正對一個星座時的位置；合畫在一張圖上的，要看得到整張圖 */
export function getViewOf(id: IauConstellationId): AtlasView {
  const owner = getArtOwner(id);
  const group = FIGURES.filter((figure) => getArtOwner(figure.id) === owner);
  const sum = [0, 1, 2].map((axis) => group.reduce((total, { center }) => total + center[axis], 0));
  const length = Math.hypot(...sum);
  const middle = sum.map((value) => value / length) as Vector;
  const radius = Math.max(
    ...group.map((figure) => getAngle(middle, figure.center) + figure.radius),
  );
  return toView(middle, Math.min(MAX_FIELD, Math.max(MIN_FIELD, radius * 3)));
}

/** 鏡頭的右方、上方與背後（赤道座標），依序排成 9 個數字；北方朝上時，東方在左邊 */
export function getAtlasAxes({ ra, dec }: AtlasView): number[] {
  const [a, d] = [ra * DEGREE, dec * DEGREE];
  const [sin, cos] = [Math.sin(a), Math.cos(a)];
  return [
    sin,
    -cos,
    0,
    -Math.sin(d) * cos,
    -Math.sin(d) * sin,
    Math.cos(d),
    -Math.cos(d) * cos,
    -Math.cos(d) * sin,
    -Math.sin(d),
  ];
}

/** 焦距，以畫面高度的一半為單位；視角以較短的一邊為準 */
export const getFocal = (field: number, aspect: number) =>
  Math.min(1, aspect) / Math.tan((field / 2) * DEGREE);

/** 某個方向在畫面上的位置（裁切空間）；在背後時為 null */
export function placeOnScreen(direction: Vector, view: AtlasView, aspect: number) {
  const axes = getAtlasAxes(view);
  const [x, y, z] = [0, 3, 6].map((start) =>
    dot(direction, axes.slice(start, start + 3) as Vector),
  );
  if (z > -0.1) return null;
  const focal = getFocal(view.field, aspect);
  return { x: ((x / -z) * focal) / aspect, y: (y / -z) * focal };
}

/** 畫面上的位置（裁切空間）是天空的哪個方向 */
export function getDirectionAt(x: number, y: number, view: AtlasView, aspect: number): Vector {
  const axes = getAtlasAxes(view);
  const focal = getFocal(view.field, aspect);
  const spot = [(x * aspect) / focal, y / focal, -1];
  const sum = [0, 1, 2].map((axis) =>
    spot.reduce((total, value, index) => total + value * axes[index * 3 + axis], 0),
  );
  const length = Math.hypot(...sum);
  return sum.map((value) => value / length) as Vector;
}

/** 離這個方向最近的星座；大的星座佔的天空多，所以把距離依範圍的大小縮短 */
export function getNearestFigure(direction: Vector): IauConstellationId {
  const getGap = ({ center, radius }: (typeof FIGURES)[number]) =>
    getAngle(center, direction) / Math.sqrt(radius);
  return FIGURES.reduce((best, figure) => (getGap(figure) < getGap(best) ? figure : best)).id;
}

/** 點選的星座：reach 度以內有連線時是最近的那一條，沒有時是最近的星座 */
export function getFigureAt(direction: Vector, reach: number): IauConstellationId {
  let best = { id: getNearestFigure(direction), gap: reach };
  for (const { id, segments } of FIGURES) {
    for (const [from, to] of segments) {
      const gap = getSegmentGap(direction, from, to);
      if (gap < best.gap) best = { id, gap };
    }
  }
  return best.id;
}

/** 到一段連線最近的角度（度） */
function getSegmentGap(direction: Vector, from: Vector, to: Vector): number {
  const along = to.map((value, axis) => value - from[axis]) as Vector;
  const offset = direction.map((value, axis) => value - from[axis]) as Vector;
  const ratio = Math.min(1, Math.max(0, dot(offset, along) / (dot(along, along) || 1)));
  const spot = from.map((value, axis) => value + along[axis] * ratio);
  const length = Math.hypot(...spot);
  return getAngle(direction, spot.map((value) => value / length) as Vector);
}

export const startAtlas = (id: IauConstellationId): Atlas => ({
  view: getViewOf(id),
  current: id,
  flight: null,
  rested: 0,
});

/** 移到另一個星座；已經在那裡或正要過去時不變 */
export function flyTo(atlas: Atlas, id: IauConstellationId): Atlas {
  const { view, current, flight } = atlas;
  const gap = getAngle(getForward(view), getForward(getViewOf(id)));
  if (current === id && (flight || gap < 0.1)) return atlas;
  return { view, current: id, flight: { from: view, seconds: 0 }, rested: 0 };
}

/** 轉動天空（弧度，見 useTurnDrag），突顯畫面中央的星座 */
export function turnAtlas({ view }: Atlas, yaw: number, pitch: number): Atlas {
  const dec = Math.min(MAX_DEC, Math.max(-MAX_DEC, view.dec + pitch / DEGREE));
  // 靠近天極時赤經的間隔變窄，多轉一點，畫面上移動的距離才相同
  const wide = Math.max(0.25, Math.cos(dec * DEGREE));
  const ra = (view.ra - yaw / DEGREE / wide + 360) % 360;
  const turned = { ...view, ra, dec };
  return {
    view: turned,
    current: getNearestFigure(getForward(turned)),
    flight: null,
    rested: 0,
  };
}

/** 經過 seconds 秒之後；order 是播放的順序，沒有在播放時為 null */
export function advanceAtlas(
  atlas: Atlas,
  seconds: number,
  order: IauConstellationId[] | null,
): Atlas {
  const { flight, current } = atlas;
  if (flight) {
    const { from } = flight;
    const goal = getViewOf(current);
    const angle = getAngle(getForward(from), getForward(goal));
    // 赤經走較近的那一邊。沿著大圓走會經過天極旁邊，北方朝上的鏡頭在那裡會突然翻轉
    const around = ((goal.ra - from.ra + 540) % 360) - 180;
    const elapsed = flight.seconds + seconds;
    const distance = Math.max(angle, Math.abs(around));
    const progress = Math.min(1, elapsed / (FLIGHT_SECONDS + distance * SECONDS_PER_DEGREE));
    if (progress === 1) return { ...atlas, view: goal, flight: null, rested: 0 };
    const eased = progress * progress * (3 - 2 * progress);
    const mix = (start: number, end: number) => start + (end - start) * eased;
    // 途中拉遠一點，看得出移到哪裡
    const lift = Math.sin(eased * Math.PI) * Math.min(20, angle * 0.25);
    return {
      ...atlas,
      view: {
        ra: (from.ra + around * eased + 360) % 360,
        dec: mix(from.dec, goal.dec),
        field: Math.min(MAX_FIELD, mix(from.field, goal.field) + lift),
      },
      flight: { from, seconds: elapsed },
    };
  }
  const rested = atlas.rested + seconds;
  if (!order || rested < REST_SECONDS) return { ...atlas, rested };
  return flyTo(atlas, getNeighbor(order, current, 1));
}

/** 清單中的前一個或後一個，到底時由頭開始 */
export const getNeighbor = (order: IauConstellationId[], id: IauConstellationId, step: 1 | -1) =>
  order[(order.indexOf(id) + step + order.length) % order.length];
