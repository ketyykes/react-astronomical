export type Vector = [number, number, number];

const DEGREE = Math.PI / 180;
/** 從地球看到的太陽半徑（度） */
export const SUN_RADIUS = 0.2666;

/** 看的方向（度）：方位以往右為正，仰角以地平線為 0 */
export interface Look {
  azimuth: number;
  altitude: number;
}

/** 方向在空間中的座標，三個軸是右方、前方與上方 */
export function getDirection({ azimuth, altitude }: Look): Vector {
  const [a, h] = [azimuth * DEGREE, altitude * DEGREE];
  return [Math.cos(h) * Math.sin(a), Math.cos(h) * Math.cos(a), Math.sin(h)];
}

/** 鏡頭的右方、上方與背後，依序排成 9 個數字 */
export function getAxes({ azimuth, altitude }: Look): number[] {
  const [a, h] = [azimuth * DEGREE, altitude * DEGREE];
  return [
    Math.cos(a),
    -Math.sin(a),
    0,
    -Math.sin(h) * Math.sin(a),
    -Math.sin(h) * Math.cos(a),
    Math.cos(h),
    -Math.cos(h) * Math.sin(a),
    -Math.cos(h) * Math.cos(a),
    -Math.sin(h),
  ];
}

/** 從太陽的方向看地面：右方、上方與朝向太陽的方向，依序排成 9 個數字 */
export function getShadowAxes(sun: Look): number[] {
  const [x, y, z] = getDirection(sun);
  const flat = Math.hypot(x, y);
  return [y / flat, -x / flat, 0, (-x * z) / flat, (-y * z) / flat, flat, x, y, z];
}
