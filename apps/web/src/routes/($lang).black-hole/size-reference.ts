import { KM_PER_AU } from "@/lib/astronomy/constants";

// 台灣本島最長的距離，由對照圖的外框量得，文字與圖才會一致；官方公布的南北縱長為 394 公里
const TAIWAN_LENGTH_KM = 383;
// IAU 2015 標稱值
export const SUN_RADIUS_KM = 695_700;
// 軌道半長軸取自 JPL，https://ssd.jpl.nasa.gov/planets/approx_pos.html
export const MERCURY_ORBIT_KM = 0.3871 * KM_PER_AU;
export const NEPTUNE_ORBIT_KM = 30.07 * KM_PER_AU;

/** 挑一個大小接近的東西和視界比較；ratio 為視界直徑是它的幾倍 */
export function getSizeReference(horizonKm: number) {
  if (horizonKm < TAIWAN_LENGTH_KM) {
    return { id: "taiwan", ratio: (2 * horizonKm) / TAIWAN_LENGTH_KM } as const;
  }
  if (horizonKm < MERCURY_ORBIT_KM) {
    return { id: "sun", ratio: horizonKm / SUN_RADIUS_KM } as const;
  }
  return { id: "neptune", ratio: horizonKm / NEPTUNE_ORBIT_KM } as const;
}

export type SizeReferenceId = ReturnType<typeof getSizeReference>["id"];
