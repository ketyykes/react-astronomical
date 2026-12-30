import { findEclipse } from "@/lib/astronomy/eclipses.server";
import type { CityId } from "@/lib/cities";
import { getFullSeconds } from "@/lib/eclipse-format";
import { getLocalCircumstances } from "@/lib/eclipse-map/besselian";
import { findEclipseMap } from "@/lib/eclipse-map/eclipse-map.server";

// 全食帶裡的主要城市；市中心的座標取自英文維基百科
const TOTALITY_CITIES = {
  "total-solar-eclipse-2027-08-02": [
    { id: "cadiz", latitude: 36.535, longitude: -6.298, timeZone: "Europe/Madrid" },
    { id: "malaga", latitude: 36.719, longitude: -4.42, timeZone: "Europe/Madrid" },
    // 摩洛哥 2026 年 9 月起改用世界時；直接寫 UTC，時區資料較舊的瀏覽器才不會差一小時
    { id: "tangier", latitude: 35.777, longitude: -5.804, timeZone: "UTC" },
    { id: "oran", latitude: 35.697, longitude: -0.633, timeZone: "Africa/Algiers" },
    { id: "sfax", latitude: 34.74, longitude: 10.76, timeZone: "Africa/Tunis" },
    { id: "benghazi", latitude: 32.117, longitude: 20.067, timeZone: "Africa/Tripoli" },
    { id: "luxor", latitude: 25.697, longitude: 32.644, timeZone: "Africa/Cairo" },
    { id: "jeddah", latitude: 21.543, longitude: 39.173, timeZone: "Asia/Riyadh" },
    { id: "mecca", latitude: 21.422, longitude: 39.823, timeZone: "Asia/Riyadh" },
    { id: "sanaa", latitude: 15.348, longitude: 44.206, timeZone: "Asia/Aden" },
  ],
  "total-solar-eclipse-2028-07-22": [
    { id: "kununurra", latitude: -15.774, longitude: 128.739, timeZone: "Australia/Perth" },
    { id: "tennantCreek", latitude: -19.647, longitude: 134.19, timeZone: "Australia/Darwin" },
    { id: "dubbo", latitude: -32.257, longitude: 148.601, timeZone: "Australia/Sydney" },
    { id: "orange", latitude: -33.283, longitude: 149.1, timeZone: "Australia/Sydney" },
    { id: "sydney", latitude: -33.87, longitude: 151.21, timeZone: "Australia/Sydney" },
    { id: "queenstown", latitude: -45.031, longitude: 168.662, timeZone: "Pacific/Auckland" },
    { id: "dunedin", latitude: -45.874, longitude: 170.504, timeZone: "Pacific/Auckland" },
  ],
  "total-solar-eclipse-2030-11-25": [
    { id: "windhoek", latitude: -22.57, longitude: 17.084, timeZone: "Africa/Windhoek" },
    {
      id: "pietermaritzburg",
      latitude: -29.617,
      longitude: 30.383,
      timeZone: "Africa/Johannesburg",
    },
    { id: "durban", latitude: -29.883, longitude: 31.05, timeZone: "Africa/Johannesburg" },
    { id: "streakyBay", latitude: -32.799, longitude: 134.205, timeZone: "Australia/Adelaide" },
  ],
} as const;

export type TotalityCityId = (typeof TOTALITY_CITIES)[keyof typeof TOTALITY_CITIES][number]["id"];

export interface TotalityCity {
  id: TotalityCityId;
  timeZone: string;
  // 食甚
  time: Date;
  durationSeconds: number;
  // 食甚時太陽的仰角（度）
  altitude: number;
}

/** 也是觀測城市時（雪梨），沿用專頁開頭的長度，同一頁的數字才會相同 */
function getCityDuration(slug: string, id: TotalityCityId): number | null {
  const eclipse = findEclipse(slug);
  const view = eclipse?.type === "solar" ? eclipse.cities[id as CityId] : undefined;
  return view ? getFullSeconds(view, view) : null;
}

const cache = new Map<string, TotalityCity[]>();

/** 這次日全食的全食帶裡有哪些城市，依月影經過的順序；只整理了 2027、2028 與 2030 年 */
export function getTotalityCities(slug: string): TotalityCity[] {
  const cached = cache.get(slug);
  if (cached) return cached;
  const cities = findTotalityCities(slug);
  cache.set(slug, cities);
  return cities;
}

function findTotalityCities(slug: string): TotalityCity[] {
  const map = findEclipseMap(slug);
  if (!map || !(slug in TOTALITY_CITIES)) return [];

  return TOTALITY_CITIES[slug as keyof typeof TOTALITY_CITIES]
    .flatMap(({ id, latitude, longitude, timeZone }): TotalityCity[] => {
      const view = getLocalCircumstances(map.elements, latitude, longitude);
      if (view.kind !== "total") return [];
      return [
        {
          id,
          timeZone,
          time: new Date(view.peak),
          durationSeconds: getCityDuration(slug, id) ?? (view.totalEnd! - view.totalBegin!) / 1000,
          altitude: view.altitude,
        },
      ];
    })
    .sort((a, b) => a.time.getTime() - b.time.getTime());
}
