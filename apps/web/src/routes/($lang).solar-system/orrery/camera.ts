// 立體太陽系的鏡頭。座標與俯瞰圖相同單位（海王星軌道半徑約 94），
// x 軸指向春分點、y 軸為黃經 90 度、z 軸為黃道北方

export type Vector3 = [number, number, number];

export interface Pose {
  // 鏡頭對準的點
  target: Vector3;
  // 繞著黃道北方轉動的角度（弧度），0 時春分點在右邊，與俯瞰圖相同
  yaw: number;
  // 視線與黃道面的夾角（弧度），π/2 是正上方
  pitch: number;
  distance: number;
}

/** 訪客拖曳出來的視角 */
export interface Turn {
  yaw: number;
  pitch: number;
}

/** 焦距；距離等於焦距時，target 附近的一個單位就是畫面上的一個單位 */
export const FOCAL = 320;
export const MIN_PITCH = -0.3;
export const MAX_PITCH = Math.PI / 2;
const PANORAMA_TURN: Turn = { yaw: 0, pitch: (35 * Math.PI) / 180 };
// 放低之後圖是扁的，鏡頭可以再靠近一點
const PANORAMA_DISTANCE = 300;
// 靠近時，行星的半徑佔這麼多單位；圖的半徑是 100
const CLOSE_UP_RADIUS = 40;
// 鏡頭在太陽方向旁邊這麼多，看得到明暗交界
const CLOSE_UP_ANGLE = (52 * Math.PI) / 180;
const CLOSE_UP_PITCH = (14 * Math.PI) / 180;

export const overheadPose: Pose = {
  target: [0, 0, 0],
  yaw: 0,
  pitch: Math.PI / 2,
  distance: FOCAL,
};

export const initialTurn = PANORAMA_TURN;

export function panoramaPose({ yaw, pitch }: Turn): Pose {
  // 拉到正上方時退回原來的距離，外圈才不會超出畫面
  const flatness = Math.cos(pitch);
  return {
    target: [0, 0, 0],
    yaw,
    pitch,
    distance: FOCAL + (PANORAMA_DISTANCE - FOCAL) * Math.min(1, flatness * 1.3),
  };
}

/** 靠近一顆行星，turn 是相對於預設角度再轉多少 */
export function closeUpPose(position: Vector3, radius: number, turn: Turn): Pose {
  const toSun = Math.atan2(-position[1], -position[0]);
  return {
    target: position,
    // 鏡頭在 yaw - 90 度的方向
    yaw: toSun + CLOSE_UP_ANGLE + Math.PI / 2 + turn.yaw,
    pitch: CLOSE_UP_PITCH + turn.pitch,
    distance: (radius * FOCAL) / CLOSE_UP_RADIUS,
  };
}

const mix = (from: number, to: number, ratio: number) => from + (to - from) * ratio;

/** 兩個鏡頭之間；ratio 為 0 至 1。轉動取較近的方向，距離以倍數變化，靠近時才不會突然加速 */
export function mixPose(from: Pose, to: Pose, ratio: number): Pose {
  if (ratio <= 0) return from;
  const turn = Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw));
  const distance = from.distance * (to.distance / from.distance) ** ratio;
  // 對準的點隨著距離縮短而靠近，行星在途中才不會跑出畫面
  const change = to.distance - from.distance;
  const slide = Math.abs(change) < 1e-6 ? ratio : (distance - from.distance) / change;
  return {
    target: from.target.map((value, axis) => mix(value, to.target[axis], slide)) as Vector3,
    yaw: from.yaw + turn * ratio,
    pitch: mix(from.pitch, to.pitch, ratio),
    distance,
  };
}

/** 畫面的右、上與朝向鏡頭的方向 */
export function getAxes({ yaw, pitch }: Pose) {
  const [sinYaw, cosYaw] = [Math.sin(yaw), Math.cos(yaw)];
  const [sinPitch, cosPitch] = [Math.sin(pitch), Math.cos(pitch)];
  return {
    right: [cosYaw, sinYaw, 0] as Vector3,
    up: [-sinYaw * sinPitch, cosYaw * sinPitch, cosPitch] as Vector3,
    toward: [sinYaw * cosPitch, -cosYaw * cosPitch, sinPitch] as Vector3,
  };
}

export const dot = (a: Vector3, b: Vector3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export interface Projected {
  // 俯瞰圖的座標：x 向右、y 向下
  x: number;
  y: number;
  // 放大的倍數；在鏡頭後面時為 0
  scale: number;
  // 離鏡頭的距離
  depth: number;
}

export function project(pose: Pose, point: Vector3): Projected {
  const { right, up, toward } = getAxes(pose);
  const offset = point.map((value, axis) => value - pose.target[axis]) as Vector3;
  const depth = pose.distance - dot(offset, toward);
  const scale = depth > pose.distance * 1e-3 ? FOCAL / depth : 0;
  return { x: dot(offset, right) * scale, y: -dot(offset, up) * scale, scale, depth };
}

export const clampPitch = (pitch: number) => Math.min(MAX_PITCH, Math.max(MIN_PITCH, pitch));
