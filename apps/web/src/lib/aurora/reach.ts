import type { AuroraPlace } from "./places";

// 純函式，前端可匯入。NOAA 的近似：Kp 0 時極光帶靠赤道的邊緣在地磁緯度 66 度，Kp 每升一級往赤道移 2 度
// https://www.swpc.noaa.gov/content/tips-viewing-aurora
const OVAL_EDGE = 66;
const DEGREES_PER_KP = 2;
// 離邊緣 3 度（約 330 公里）以內，極光可能出現在天邊；到 7 度（約 780 公里）為止，要很亮才看得到。
// 7 度取自澳洲氣象局的對照表：Kp 3 時看得到的北界是塔斯馬尼亞南部，Kp 5 是維多利亞海岸，和上面的邊緣都差 6 到 8 度。
// https://sws.bom.gov.au/Aurora/1/1
const NEAR_DEGREES = 3;
const VISIBLE_DEGREES = 7;

type MagneticPlace = Pick<AuroraPlace, "geomagneticLatitude">;

/** 極光相對於地點的位置：頭頂附近、天邊、很亮時才在天邊、太遠 */
export type AuroraReach = "overhead" | "near" | "distant" | "beyond";

/** 地點離極光帶的邊緣多遠（地磁緯度，度）；0 以下代表已經在極光帶裡 */
export function getOvalDistance({ geomagneticLatitude }: MagneticPlace, kp: number): number {
  return OVAL_EDGE - DEGREES_PER_KP * kp - Math.abs(geomagneticLatitude);
}

export function getReach(distance: number): AuroraReach {
  if (distance <= 0) return "overhead";
  if (distance <= NEAR_DEGREES) return "near";
  return distance <= VISIBLE_DEGREES ? "distant" : "beyond";
}

/** 極光可能出現在天邊、可能到頭頂，各需要多高的 Kp（整數） */
export function getNeededKp(place: MagneticPlace): { horizon: number; overhead: number } {
  const toKp = (degrees: number) => Math.max(Math.ceil(degrees / DEGREES_PER_KP), 0);
  const distance = getOvalDistance(place, 0);
  return { horizon: toKp(distance - VISIBLE_DEGREES), overhead: toKp(distance) };
}
