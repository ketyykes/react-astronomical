// 純資料，前端可匯入；名稱放在語系檔 aurora.ts
export const AURORA_PLACES = [
  { id: "yellowknife", latitude: 62.45, longitude: -114.37, timeZone: "America/Yellowknife" },
  { id: "fairbanks", latitude: 64.84, longitude: -147.72, timeZone: "America/Anchorage" },
  { id: "reykjavik", latitude: 64.15, longitude: -21.94, timeZone: "Atlantic/Reykjavik" },
  { id: "tromso", latitude: 69.65, longitude: 18.96, timeZone: "Europe/Oslo" },
  { id: "abisko", latitude: 68.35, longitude: 18.83, timeZone: "Europe/Stockholm" },
  { id: "rovaniemi", latitude: 66.5, longitude: 25.73, timeZone: "Europe/Helsinki" },
  { id: "queenstown", latitude: -45.03, longitude: 168.66, timeZone: "Pacific/Auckland" },
  { id: "hobart", latitude: -42.88, longitude: 147.33, timeZone: "Australia/Hobart" },
] as const;

export type AuroraPlaceId = (typeof AURORA_PLACES)[number]["id"];

export interface AuroraPlace {
  id: AuroraPlaceId;
  latitude: number;
  longitude: number;
  timeZone: string;
}

/** 代碼缺少或無法辨識時使用黃刀鎮（清單第一筆） */
export function resolveAuroraPlace(id: string | null | undefined): AuroraPlace {
  return AURORA_PLACES.find((place) => place.id === id) ?? AURORA_PLACES[0];
}
