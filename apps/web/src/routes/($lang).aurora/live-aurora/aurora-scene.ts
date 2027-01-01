import type { AuroraPlace } from "@/lib/aurora/places";
import { getOvalDistance } from "@/lib/aurora/reach";

const RADIANS = Math.PI / 180;
const EARTH_RADIUS = 6371;
const KM_PER_DEGREE = 111;
// 極光帶靠極點的一側大約在地磁緯度 74 度，只用來決定畫到多遠
const POLEWARD_LATITUDE = 74;

/** 極光帶在地面上的範圍（公里，往極點方向為正）與強弱（0 至 1） */
export interface AuroraBand {
  near: number;
  far: number;
  strength: number;
}

/** Kp 可以不是整數，拖動滑桿時才會連續變化 */
export function getAuroraBand(
  place: Pick<AuroraPlace, "geomagneticLatitude">,
  kp: number,
): AuroraBand {
  return {
    near: getOvalDistance(place, kp) * KM_PER_DEGREE,
    far: (POLEWARD_LATITUDE - Math.abs(place.geomagneticLatitude)) * KM_PER_DEGREE,
    strength: Math.min(1, Math.max(0, kp / 9)),
  };
}

/** 離地面 height 公里、水平距離 distance 公里的東西，看起來在地平線上方幾度；已計入地球的弧度 */
export function getElevation(distance: number, height: number): number {
  const angle = Math.abs(distance) / EARTH_RADIUS;
  const rise = Math.cos(angle) - EARTH_RADIUS / (EARTH_RADIUS + height);
  return Math.atan2(rise, Math.sin(angle)) / RADIANS;
}

/** 看的方向（度）：方位由北往東算，仰角以地平線為 0 */
export interface ViewDirection {
  azimuth: number;
  altitude: number;
}

const ALTITUDE = { min: 8, max: 60 };

/** 一開始面向極點，那是極光帶的方向 */
export function getStartView(latitude: number): ViewDirection {
  return { azimuth: latitude > 0 ? 0 : 180, altitude: 24 };
}

/** 轉頭（弧度，見 useTurnDrag） */
export function turnHead(view: ViewDirection, yaw: number, pitch: number): ViewDirection {
  return {
    azimuth: (((view.azimuth + yaw / RADIANS) % 360) + 360) % 360,
    altitude: Math.min(ALTITUDE.max, Math.max(ALTITUDE.min, view.altitude + pitch / RADIANS)),
  };
}

const DIRECTIONS = ["n", "ne", "e", "se", "s", "sw", "w", "nw"] as const;

export function getDirectionName({ azimuth }: ViewDirection) {
  return DIRECTIONS[Math.round(azimuth / 45) % 8];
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
