/** 查得到過境的太空站，以及各自的網頁（不含語系前綴） */
export const STATION_PATHS = { iss: "/iss", tiangong: "/iss/tiangong" } as const;

export type StationId = keyof typeof STATION_PATHS;

export const STATION_IDS = ["iss", "tiangong"] as const satisfies StationId[];

/** 兩座太空站共用同一組頁面，由網址區分 */
export function getStationFromPathname(pathname: string): StationId {
  let path = pathname;
  try {
    // React Router 比對時會解碼且不分大小寫
    path = decodeURIComponent(pathname);
  } catch {
    // 格式錯誤的編碼不會對應到天宮的頁面
  }
  return /\/iss\/tiangong\/?$/i.test(path) ? "tiangong" : "iss";
}
