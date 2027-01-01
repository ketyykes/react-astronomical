const RADIANS = Math.PI / 180;

/** 看的方向（度）：方位由北往東算，仰角以地平線為 0 */
export interface ViewDirection {
  azimuth: number;
  altitude: number;
}

const MIN_ALTITUDE = 8;

/** 轉頭（弧度，見 useTurnDrag），最高抬到 maxAltitude 度 */
export function turnHead(
  view: ViewDirection,
  yaw: number,
  pitch: number,
  maxAltitude = 60,
): ViewDirection {
  return {
    azimuth: (((view.azimuth + yaw / RADIANS) % 360) + 360) % 360,
    altitude: Math.min(maxAltitude, Math.max(MIN_ALTITUDE, view.altitude + pitch / RADIANS)),
  };
}

type Vector = number[];

/** 鏡頭的右方、上方與背後，以東、北、天頂為座標軸 */
export function getViewAxes({ azimuth, altitude }: ViewDirection): [Vector, Vector, Vector] {
  const [a, h] = [azimuth * RADIANS, altitude * RADIANS];
  return [
    [Math.cos(a), -Math.sin(a), 0],
    [-Math.sin(h) * Math.sin(a), -Math.sin(h) * Math.cos(a), Math.cos(h)],
    [-Math.cos(h) * Math.sin(a), -Math.cos(h) * Math.cos(a), -Math.sin(h)],
  ];
}
