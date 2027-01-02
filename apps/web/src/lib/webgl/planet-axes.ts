const RADIANS = Math.PI / 180;

/** 畫面的座標：往右、往上、朝向觀察者 */
export type Vector3 = [number, number, number];

const cross = (a: Vector3, b: Vector3): Vector3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/**
 * 行星的三個軸：經度 0 度、東經 90 度與北極。angle 是北極由畫面上方順時針轉了幾度、
 * tilt 是朝我們傾斜幾度、longitude 是正對我們的經度
 */
export function getPlanetAxes({
  axisAngle,
  axisTilt,
  longitude,
}: {
  axisAngle: number;
  axisTilt: number;
  longitude: number;
}): [Vector3, Vector3, Vector3] {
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
