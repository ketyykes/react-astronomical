import type { Figure } from "../planet-details.server";

const RADIANS = Math.PI / 180;

/** 畫面的座標：往右、往上、朝向觀察者 */
export type Vector3 = [number, number, number];

/** 繞著看的角度（弧度），見 useTurnDrag */
export interface Turn {
  yaw: number;
  pitch: number;
}

const cross = (a: Vector3, b: Vector3): Vector3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** 行星的三個軸：經度 0 度、東經 90 度與北極。longitude 是正對地球的經度 */
export function getPlanetAxes({
  axisAngle,
  axisTilt,
  longitude,
}: Pick<Figure, "axisAngle" | "axisTilt"> & { longitude: number }): [Vector3, Vector3, Vector3] {
  const [angle, tilt, lon] = [axisAngle * RADIANS, axisTilt * RADIANS, longitude * RADIANS];
  const pole: Vector3 = [
    Math.sin(angle) * Math.cos(tilt),
    Math.cos(angle) * Math.cos(tilt),
    Math.sin(tilt),
  ];
  // 赤道上往東 90 度，在圖上和北極垂直
  const side: Vector3 = [Math.cos(angle), -Math.sin(angle), 0];
  const facing = cross(side, pole);
  const [sin, cos] = [Math.sin(lon), Math.cos(lon)];
  return [
    facing.map((value, i) => value * cos - side[i] * sin) as Vector3,
    facing.map((value, i) => value * sin + side[i] * cos) as Vector3,
    pole,
  ];
}

/** 從行星看太陽的方向，由照亮的比例與亮的一側算出 */
export function getSunDirection({
  sunAngle,
  illumination,
}: Pick<Figure, "sunAngle" | "illumination">): Vector3 {
  const toward = 2 * illumination - 1;
  const across = Math.sqrt(Math.max(0, 1 - toward * toward));
  return [Math.sin(sunAngle * RADIANS) * across, Math.cos(sunAngle * RADIANS) * across, toward];
}

/** 繞著看的時候，行星與陽光一起轉動 */
export function turnVector([x, y, z]: Vector3, { yaw, pitch }: Turn): Vector3 {
  const across = x * Math.cos(yaw) - z * Math.sin(yaw);
  const depth = x * Math.sin(yaw) + z * Math.cos(yaw);
  return [
    across,
    y * Math.cos(pitch) - depth * Math.sin(pitch),
    y * Math.sin(pitch) + depth * Math.cos(pitch),
  ];
}
