import type { AuroraPlace } from "./places";

// 純函式，前端可匯入。Kp 都是畫面上的整數（display-kp.ts）。
// NOAA 的近似：Kp 0 時極光帶靠赤道的邊緣在地磁緯度 66 度，Kp 每升一級往赤道移 2 度；
// Kp 0 到 2 時很暗、不太活動
// https://www.swpc.noaa.gov/content/tips-viewing-aurora
const OVAL_EDGE = 66;
const DEGREES_PER_KP = 2;
export const DIM_KP = 2;
const HIGHEST_KP = 9;
// 離邊緣 3 度（約 330 公里）以內，極光可能出現在天邊；到 7 度（約 780 公里）為止，要很亮才看得到。
// 7 度取自澳洲氣象局的對照表：Kp 3 時看得到的北界是塔斯馬尼亞南部，Kp 5 是維多利亞海岸，和上面的邊緣都差 6 到 8 度。
// https://sws.bom.gov.au/Aurora/1/1
export const NEAR_DEGREES = 3;
export const VISIBLE_DEGREES = 7;

type MagneticPlace = Pick<AuroraPlace, "geomagneticLatitude">;

/** 極光相對於地點的位置：頭頂附近、天邊、很亮時才在天邊、太遠而看不到 */
export type AuroraReach = "overhead" | "near" | "distant" | "beyond";

/** 天空晴朗時看到極光的機會：很有機會、有機會、機會不大、機會很小 */
export type ClearSkyChance = "good" | "fair" | "low" | "slim";

/** 極光通常很暗，也不太活動 */
export function isDim(kp: number): boolean {
  return kp <= DIM_KP;
}

/** 地點離極光帶的邊緣多遠（地磁緯度，度）；0 以下代表已經在極光帶裡 */
export function getOvalDistance({ geomagneticLatitude }: MagneticPlace, kp: number): number {
  return OVAL_EDGE - DEGREES_PER_KP * kp - Math.abs(geomagneticLatitude);
}

export function getReach(place: MagneticPlace, kp: number): AuroraReach {
  const distance = getOvalDistance(place, kp);
  if (distance <= 0) return "overhead";
  if (distance <= NEAR_DEGREES) return "near";
  // 隔這麼遠，暗的極光等於看不到
  return distance <= VISIBLE_DEGREES && !isDim(kp) ? "distant" : "beyond";
}

/** 極光帶愈近機會愈高，很暗時少一級 */
export function getClearSkyChance(place: MagneticPlace, kp: number): ClearSkyChance {
  const reach = getReach(place, kp);
  if (reach === "overhead") return isDim(kp) ? "fair" : "good";
  if (reach === "near") return isDim(kp) ? "low" : "fair";
  return reach === "distant" ? "low" : "slim";
}

/** 天空晴朗時，機會要到 chance 那一級，至少需要多高的 Kp（整數） */
export function getNeededKp(place: MagneticPlace, chance: Exclude<ClearSkyChance, "slim">): number {
  const levels: ClearSkyChance[] = ["slim", "low", "fair", "good"];
  let kp = 0;
  while (kp < HIGHEST_KP && levels.indexOf(getClearSkyChance(place, kp)) < levels.indexOf(chance)) {
    kp += 1;
  }
  return kp;
}
