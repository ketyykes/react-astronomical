import { KM_PER_AU, SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";
import { PROBES } from "@/lib/astronomy/probes";

import type { Exoplanet } from "./exoplanets";

const SUN_RADIUS_KM = 695_700;
const SECONDS_PER_DAY = 86_400;

const [voyager] = PROBES;
/** 航海家一號相對太陽的速度 */
const VOYAGER_KM_S = (Math.hypot(...voyager.states[0].velocity) * KM_PER_AU) / SECONDS_PER_DAY;

function getAngularRadius(starRadius: number, orbitAu: number): number {
  return Math.asin((starRadius * SUN_RADIUS_KM) / (orbitAu * KM_PER_AU));
}

/** 恆星在行星的天空中看起來有多寬，從地球看到的太陽 = 1；starRadius 以太陽為 1 */
export function getStarSize(starRadius: number, orbitAu: number): number {
  return getAngularRadius(starRadius, orbitAu) / getAngularRadius(1, 1);
}

/** 站在行星上的感受與過去要多久；缺少資料的項目是 null */
export function getStandingThere(planet: Exoplanet) {
  const { distance, period, radius, mass, starlight, starSize } = planet;

  return {
    yearDays: period,
    starlight,
    starSize,
    // 地球 = 1；雲頂或地面的重力
    weight: mass !== null && radius !== null ? mass / radius ** 2 : null,
    lightYears: distance,
    voyagerYears: distance !== null ? (distance * SPEED_OF_LIGHT_KM_S) / VOYAGER_KM_S : null,
  };
}
