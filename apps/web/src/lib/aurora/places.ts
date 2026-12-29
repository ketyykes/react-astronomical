// 純資料，前端可匯入；名稱放在語系檔 aurora.ts，依國家排在一起。這些地點只用在極光頁，不是全站共用的觀測城市。
// geomagneticLatitude 是 110 公里高的修正地磁緯度（度），以 AACGM-v2 計算 2026 年底的位置，每年只變化不到 0.1 度
export const AURORA_PLACES = [
  {
    id: "yellowknife",
    country: "canada",
    latitude: 62.45,
    longitude: -114.37,
    geomagneticLatitude: 68.5,
    timeZone: "America/Yellowknife",
  },
  {
    id: "whitehorse",
    country: "canada",
    latitude: 60.72,
    longitude: -135.06,
    geomagneticLatitude: 63.3,
    timeZone: "America/Whitehorse",
  },
  {
    id: "churchill",
    country: "canada",
    latitude: 58.77,
    longitude: -94.17,
    geomagneticLatitude: 67.1,
    timeZone: "America/Winnipeg",
  },
  {
    id: "banff",
    country: "canada",
    latitude: 51.18,
    longitude: -115.57,
    geomagneticLatitude: 57.5,
    timeZone: "America/Edmonton",
  },
  {
    id: "fairbanks",
    country: "usa",
    latitude: 64.84,
    longitude: -147.72,
    geomagneticLatitude: 65.2,
    timeZone: "America/Anchorage",
  },
  {
    id: "reykjavik",
    country: "iceland",
    latitude: 64.15,
    longitude: -21.94,
    geomagneticLatitude: 64.2,
    timeZone: "Atlantic/Reykjavik",
  },
  {
    id: "vik",
    country: "iceland",
    latitude: 63.42,
    longitude: -19.01,
    geomagneticLatitude: 63,
    timeZone: "Atlantic/Reykjavik",
  },
  {
    id: "tromso",
    country: "norway",
    latitude: 69.65,
    longitude: 18.96,
    geomagneticLatitude: 67.3,
    timeZone: "Europe/Oslo",
  },
  {
    id: "lofoten",
    country: "norway",
    latitude: 68.23,
    longitude: 14.57,
    geomagneticLatitude: 66,
    timeZone: "Europe/Oslo",
  },
  {
    id: "alta",
    country: "norway",
    latitude: 69.97,
    longitude: 23.27,
    geomagneticLatitude: 67.5,
    timeZone: "Europe/Oslo",
  },
  {
    id: "abisko",
    country: "sweden",
    latitude: 68.35,
    longitude: 18.83,
    geomagneticLatitude: 65.9,
    timeZone: "Europe/Stockholm",
  },
  {
    id: "kiruna",
    country: "sweden",
    latitude: 67.86,
    longitude: 20.23,
    geomagneticLatitude: 65.4,
    timeZone: "Europe/Stockholm",
  },
  {
    id: "rovaniemi",
    country: "finland",
    latitude: 66.5,
    longitude: 25.73,
    geomagneticLatitude: 63.8,
    timeZone: "Europe/Helsinki",
  },
  {
    id: "ivalo",
    country: "finland",
    latitude: 68.66,
    longitude: 27.54,
    geomagneticLatitude: 66,
    timeZone: "Europe/Helsinki",
  },
  {
    id: "kangerlussuaq",
    country: "greenland",
    latitude: 67.01,
    longitude: -50.69,
    geomagneticLatitude: 71.3,
    timeZone: "America/Nuuk",
  },
  {
    id: "queenstown",
    country: "newZealand",
    latitude: -45.03,
    longitude: 168.66,
    geomagneticLatitude: -52.6,
    timeZone: "Pacific/Auckland",
  },
  {
    id: "stewart-island",
    country: "newZealand",
    latitude: -46.9,
    longitude: 168.13,
    geomagneticLatitude: -54.6,
    timeZone: "Pacific/Auckland",
  },
  {
    id: "hobart",
    country: "australia",
    latitude: -42.88,
    longitude: 147.33,
    geomagneticLatitude: -53.7,
    timeZone: "Australia/Hobart",
  },
] as const;

export type AuroraPlaceId = (typeof AURORA_PLACES)[number]["id"];
export type AuroraCountry = (typeof AURORA_PLACES)[number]["country"];

export interface AuroraPlace {
  id: AuroraPlaceId;
  country: AuroraCountry;
  latitude: number;
  longitude: number;
  geomagneticLatitude: number;
  timeZone: string;
}

/** 代碼缺少或無法辨識時使用黃刀鎮（清單第一筆） */
export function resolveAuroraPlace(id: string | null | undefined): AuroraPlace {
  return AURORA_PLACES.find((place) => place.id === id) ?? AURORA_PLACES[0];
}
