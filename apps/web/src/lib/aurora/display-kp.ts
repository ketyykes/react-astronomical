import type { StormScale } from "./kp-forecast.server";

const STORM_KP: Record<StormScale, number> = { G1: 5, G2: 6, G3: 7, G4: 8, G5: 9 };

/**
 * 顯示用的整數 Kp，看不看得到極光也以它判斷，畫面上的數字與結論才會一致。
 * 來源以三分之一為單位，磁暴時依 NOAA 的等級換算：4.67（5-）已是 G1，但 8.67（9-）仍是 G4，
 * 單純四捨五入會和等級不一致
 */
export function getDisplayKp(kp: number, stormScale: StormScale | null): number {
  return stormScale ? STORM_KP[stormScale] : Math.min(Math.round(kp), 4);
}
