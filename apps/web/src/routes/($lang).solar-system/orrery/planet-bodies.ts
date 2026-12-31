import type { SolarSystemPlanetId } from "@/lib/astronomy/solar-system";

import type { Vector3 } from "./camera";

interface Body {
  // 赤道半徑（公里），NASA：https://nssdc.gsfc.nasa.gov/planetary/factsheet/
  radiusKm: number;
  // 北極方向的赤經與赤緯（度，J2000），取自 IAU 2015 年的報告：https://doi.org/10.1007/s10569-017-9805-5
  pole: [number, number];
  // 金星與天王星的自轉方向和其他行星相反
  isRetrograde?: boolean;
}

export const PLANET_BODIES: Record<SolarSystemPlanetId, Body> = {
  mercury: { radiusKm: 2440.5, pole: [281.01, 61.41] },
  venus: { radiusKm: 6051.8, pole: [272.76, 67.16], isRetrograde: true },
  earth: { radiusKm: 6378.1, pole: [0, 90] },
  mars: { radiusKm: 3396.2, pole: [317.68, 52.89] },
  jupiter: { radiusKm: 71492, pole: [268.06, 64.5] },
  saturn: { radiusKm: 60268, pole: [40.59, 83.54] },
  uranus: { radiusKm: 25559, pole: [257.31, -15.18], isRetrograde: true },
  neptune: { radiusKm: 24764, pole: [299.36, 43.46] },
};

const DEGREE = Math.PI / 180;
// J2000 黃赤交角
const OBLIQUITY = 23.4392911 * DEGREE;

/** 赤道座標換到黃道座標 */
export function toEcliptic([x, y, z]: Vector3): Vector3 {
  const [sin, cos] = [Math.sin(OBLIQUITY), Math.cos(OBLIQUITY)];
  return [x, y * cos + z * sin, z * cos - y * sin];
}

/** 北極的方向，黃道座標的單位向量 */
export function getPole(id: SolarSystemPlanetId): Vector3 {
  const [ra, dec] = PLANET_BODIES[id].pole.map((value) => value * DEGREE);
  return toEcliptic([Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)]);
}

// 木星與太陽的半徑（圖的單位），行星依真實半徑的幾次方縮放。順序是對的，倍數不是；
// 太陽縮小過，但仍比每一顆行星大。真實距離時水星離太陽只有 1.2 個單位，都要小到不會碰在一起
const COMPRESSED_SIZES = { jupiter: 6.2, sun: 7, exponent: 0.4 };
const TRUE_SIZES = { jupiter: 0.62, sun: 0.7, exponent: 0.2 };
// 靠近一顆行星時，太陽再縮小成這個倍數；從行星看過去，太陽其實只是一個小圓盤
const CLOSE_SUN_SCALE = 0.4;
const TRUE_CLOSE_SUN_SCALE = 0.18;

const mix = (from: number, to: number, ratio: number) => from + (to - from) * ratio;

/** 全景裡行星的半徑 */
export function getBodyRadius(id: SolarSystemPlanetId, trueness: number): number {
  const ratio = PLANET_BODIES[id].radiusKm / PLANET_BODIES.jupiter.radiusKm;
  const [compressed, actual] = [COMPRESSED_SIZES, TRUE_SIZES].map(
    ({ jupiter, exponent }) => jupiter * ratio ** exponent,
  );
  return mix(compressed, actual, trueness);
}

/** closeness 是靠近行星的程度，0 是全景、1 是貼近 */
export function getSunRadius(trueness: number, closeness = 0): number {
  const closeScale = mix(CLOSE_SUN_SCALE, TRUE_CLOSE_SUN_SCALE, trueness);
  return mix(COMPRESSED_SIZES.sun, TRUE_SIZES.sun, trueness) * mix(1, closeScale, closeness);
}
