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
