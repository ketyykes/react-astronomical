/** 黃道經過的 13 個星座與起點的黃經（度，J2000），依 IAU 星座界線；每個延伸到下一個的起點 */
export const ECLIPTIC_CONSTELLATIONS = [
  { id: "ari", start: 28.7 },
  { id: "tau", start: 53.4 },
  { id: "gem", start: 90.1 },
  { id: "cnc", start: 118 },
  { id: "leo", start: 138 },
  { id: "vir", start: 173.9 },
  { id: "lib", start: 217.8 },
  { id: "sco", start: 241 },
  { id: "oph", start: 247.6 },
  { id: "sgr", start: 266.2 },
  { id: "cap", start: 299.7 },
  { id: "aqr", start: 327.5 },
  { id: "psc", start: 351.7 },
] as const;

/** 從太陽看出去，這個黃經（度，0 至 360）的方向在哪個星座 */
export function getEclipticConstellation(longitude: number) {
  // 雙魚座跨過 0 度，清單裡第一個起點之前也是它
  const passed = ECLIPTIC_CONSTELLATIONS.filter(({ start }) => start <= longitude);
  return (passed.at(-1) ?? ECLIPTIC_CONSTELLATIONS.at(-1)!).id;
}
