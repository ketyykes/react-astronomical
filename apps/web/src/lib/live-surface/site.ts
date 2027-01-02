import type { Look, Vector } from "./view";

const DEGREE = Math.PI / 180;

/** 天體表面的地點；北緯與東經為正 */
export interface Site {
  latitude: number;
  longitude: number;
}

/** 天體的自轉：北極的赤經與赤緯、某一刻本初子午線的角度（度） */
export interface Spin {
  pole: [ra: number, dec: number];
  turned: number;
}

export function toVector(latitude: number, longitude: number): Vector {
  const [b, l] = [latitude * DEGREE, longitude * DEGREE];
  return [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)];
}

/** 當地的東、北、上，以天體的經緯度座標表示 */
export const getLocalAxes = ({ latitude, longitude }: Site): [Vector, Vector, Vector] => [
  [-Math.sin(longitude * DEGREE), Math.cos(longitude * DEGREE), 0],
  toVector(latitude + 90, longitude),
  toVector(latitude, longitude),
];

/** 把天體的經緯度座標換成赤道座標 */
export function getToEquator({ pole: [ra, dec], turned }: Spin) {
  const angle = turned * DEGREE;
  const pole = toVector(dec, ra);
  // 本初子午線由赤道的升交點（赤經為北極加 90 度）起算
  const node: Vector = [-Math.sin(ra * DEGREE), Math.cos(ra * DEGREE), 0];
  const side: Vector = [
    pole[1] * node[2] - pole[2] * node[1],
    pole[2] * node[0] - pole[0] * node[2],
    pole[0] * node[1] - pole[1] * node[0],
  ];
  const prime = node.map((value, axis) => value * Math.cos(angle) + side[axis] * Math.sin(angle));
  const quarter = side.map((value, axis) => value * Math.cos(angle) - node[axis] * Math.sin(angle));
  return ([x, y, z]: Vector) =>
    pole.map((value, axis) => x * prime[axis] + y * quarter[axis] + z * value) as Vector;
}

/** 某個方向在當地的方位（由北往東）與仰角；axes 是同一種座標的東、北、上 */
export function getLook(direction: Vector, axes: [Vector, Vector, Vector]): Look {
  const [x, y, z] = axes.map((axis) =>
    axis.reduce((sum, value, index) => sum + value * direction[index], 0),
  );
  return {
    azimuth: (Math.atan2(x, y) / DEGREE + 360) % 360,
    altitude: Math.atan2(z, Math.hypot(x, y)) / DEGREE,
  };
}
