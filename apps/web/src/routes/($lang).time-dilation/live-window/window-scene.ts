import type { DestinationId } from "@/lib/physics/time-dilation";

const DEGREE = Math.PI / 180;

// 目的地在天空中的位置（J2000，度）：取自維基百科各天體的條目
export const HEADINGS: Record<DestinationId, [ra: number, dec: number]> = {
  "proxima-centauri": [217.43, -62.68],
  "trappist-1": [346.62, -5.04],
  "galactic-center": [266.42, -29.01],
  andromeda: [10.68, 41.27],
};

// 視野上下的範圍（度）
export const FIELD = 75;

/** 看的方向：由正前方往右、往上轉了幾度 */
export interface WindowView {
  yaw: number;
  pitch: number;
}

const MAX_PITCH = 80;

export const turnView = ({ yaw, pitch }: WindowView, right: number, up: number): WindowView => ({
  yaw: ((((yaw + right / DEGREE + 180) % 360) + 360) % 360) - 180,
  pitch: Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch + up / DEGREE)),
});

type Vector = [number, number, number];

const cross = ([a, b, c]: Vector, [x, y, z]: Vector): Vector => [
  b * z - c * y,
  c * x - a * z,
  a * y - b * x,
];

/** 船頭朝向目的地、上方朝北：右方、上方與前方（赤道座標） */
export function getShipAxes([ra, dec]: [number, number]): [Vector, Vector, Vector] {
  const [a, d] = [ra * DEGREE, dec * DEGREE];
  const forward: Vector = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  // 從裡面看天球，赤經往左增加
  const right: Vector = [Math.sin(a), -Math.cos(a), 0];
  return [right, cross(right, forward), forward];
}

/** 鏡頭的右方、上方與背後（赤道座標），依序排成 9 個數字 */
export function getWindowAxes(heading: [number, number], { yaw, pitch }: WindowView): number[] {
  const [right, up, forward] = getShipAxes(heading);
  const [y, p] = [yaw * DEGREE, pitch * DEGREE];
  const mix = (x: number, z: number, w: number) =>
    [0, 1, 2].map((axis) => x * right[axis] + z * up[axis] + w * forward[axis]);
  return [
    ...mix(Math.cos(y), 0, -Math.sin(y)),
    ...mix(-Math.sin(p) * Math.sin(y), Math.cos(p), -Math.sin(p) * Math.cos(y)),
    ...mix(-Math.cos(p) * Math.sin(y), -Math.sin(p), -Math.cos(p) * Math.cos(y)),
  ];
}

/**
 * 光行差：靜止時離正前方 angle 度的星，以 beta 倍光速飛行時看起來離正前方幾度。
 * tan(θ′/2) = √((1 − β) ÷ (1 + β)) × tan(θ/2)
 */
export function getShownAngle(angle: number, beta: number): number {
  const squeeze = Math.sqrt((1 - beta) / (1 + beta));
  return (2 * Math.atan(squeeze * Math.tan((angle / 2) * DEGREE))) / DEGREE;
}

/** 正前方的光，頻率變成幾倍 */
export const getForwardShift = (beta: number) => Math.sqrt((1 + beta) / (1 - beta));

// 速度以「快度」變化，加速才像一直用同樣的力道推
export const mixSpeed = (from: number, to: number, ratio: number) =>
  Math.tanh(Math.atanh(from) + (Math.atanh(to) - Math.atanh(from)) * ratio);

/** 正前方在畫面上的位置，以畫面高度的百分比表示、由中央起算；在背後或畫面外時為 null */
export function placeForward({ yaw, pitch }: WindowView): { x: number; y: number } | null {
  const [y, p] = [yaw * DEGREE, pitch * DEGREE];
  const depth = Math.cos(p) * Math.cos(y);
  if (depth < 0.2) return null;
  const scale = 50 / Math.tan((FIELD / 2) * DEGREE) / depth;
  return { x: -Math.sin(y) * scale, y: Math.sin(p) * Math.cos(y) * scale };
}

export interface Flight {
  beta: number;
  view: WindowView;
}

/** 目前的速度與方向，以及正要變成的樣子 */
export interface FlightState {
  flight: Flight;
  motion: { from: Flight; to: Flight; elapsed: number; duration: number } | null;
}

/** 開始變成另一個速度或方向；還沒完成的其他變化繼續 */
export function startMotion(
  { flight, motion }: FlightState,
  target: Partial<Flight>,
  duration: number,
): FlightState {
  const to = { ...flight, ...motion?.to, ...target };
  // 往較近的一邊轉
  const turn = ((((to.view.yaw - flight.view.yaw + 180) % 360) + 360) % 360) - 180;
  const view = { ...to.view, yaw: flight.view.yaw + turn };
  return { flight, motion: { from: flight, to: { ...to, view }, elapsed: 0, duration } };
}

/** 過了 passed 毫秒 */
export function advanceFlight(state: FlightState, passed: number): FlightState {
  if (!state.motion) return state;
  const { from, to, duration } = state.motion;
  const elapsed = state.motion.elapsed + passed;
  if (elapsed >= duration) return { flight: to, motion: null };
  const ratio = (elapsed / duration) ** 2 * (3 - (2 * elapsed) / duration);
  const mix = (start: number, end: number) => start + (end - start) * ratio;
  return {
    flight: {
      beta: mixSpeed(from.beta, to.beta, ratio),
      view: { yaw: mix(from.view.yaw, to.view.yaw), pitch: mix(from.view.pitch, to.view.pitch) },
    },
    motion: { from, to, elapsed, duration },
  };
}

/** 轉頭；正在改變速度時，速度照樣改變 */
export function turnFlight({ flight, motion }: FlightState, right: number, up: number) {
  const view = turnView(flight.view, right, up);
  return {
    flight: { ...flight, view },
    motion: motion && {
      ...motion,
      from: { ...motion.from, view },
      to: { ...motion.to, view },
    },
  };
}
