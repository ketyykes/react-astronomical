import { type GeoPoint, getDirection } from "@/lib/webgl/globe-view";

// 各地的中心，北緯與東經為正；取自 USGS 行星地名表 https://planetarynames.wr.usgs.gov/Page/MARS/target
const REGIONS = {
  syrtis: { latitude: 9, longitude: 67 },
  arabia: { latitude: 21, longitude: 6 },
  chryse: { latitude: 28, longitude: -40 },
  valles: { latitude: -14, longitude: -59 },
  tharsis: { latitude: 2, longitude: -113 },
  olympus: { latitude: 19, longitude: -134 },
  amazonis: { latitude: 26, longitude: -163 },
  elysium: { latitude: 3, longitude: 155 },
  gale: { latitude: -5, longitude: 138 },
  isidis: { latitude: 14, longitude: 88 },
  tyrrhena: { latitude: -12, longitude: 89 },
  hellas: { latitude: -42, longitude: 70 },
  noachis: { latitude: -50, longitude: -5 },
  sirenum: { latitude: -40, longitude: -150 },
  cimmeria: { latitude: -35, longitude: 145 },
  utopia: { latitude: 47, longitude: 118 },
} satisfies Record<string, GeoPoint>;

export type MarsRegion = keyof typeof REGIONS;

/** 離某個地點最近的是哪裡 */
export function getNearestRegion(point: GeoPoint): MarsRegion {
  const from = getDirection(point);
  const getCloseness = (id: MarsRegion) =>
    getDirection(REGIONS[id]).reduce((sum, value, axis) => sum + value * from[axis], 0);
  const ids = Object.keys(REGIONS) as MarsRegion[];
  return ids.reduce((best, id) => (getCloseness(id) > getCloseness(best) ? id : best));
}
