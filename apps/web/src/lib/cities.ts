export const CITIES = [
  { id: "taipei", latitude: 25.03, longitude: 121.56, timeZone: "Asia/Taipei" },
  { id: "taoyuan", latitude: 24.99, longitude: 121.3, timeZone: "Asia/Taipei" },
  { id: "taichung", latitude: 24.15, longitude: 120.67, timeZone: "Asia/Taipei" },
  { id: "tainan", latitude: 22.99, longitude: 120.21, timeZone: "Asia/Taipei" },
  { id: "kaohsiung", latitude: 22.63, longitude: 120.3, timeZone: "Asia/Taipei" },
  { id: "hualien", latitude: 23.98, longitude: 121.6, timeZone: "Asia/Taipei" },
  { id: "penghu", latitude: 23.57, longitude: 119.58, timeZone: "Asia/Taipei" },
  { id: "hong-kong", latitude: 22.32, longitude: 114.17, timeZone: "Asia/Hong_Kong" },
  { id: "tokyo", latitude: 35.68, longitude: 139.69, timeZone: "Asia/Tokyo" },
  { id: "singapore", latitude: 1.35, longitude: 103.82, timeZone: "Asia/Singapore" },
  { id: "sydney", latitude: -33.87, longitude: 151.21, timeZone: "Australia/Sydney" },
  { id: "london", latitude: 51.51, longitude: -0.13, timeZone: "Europe/London" },
  { id: "new-york", latitude: 40.71, longitude: -74.01, timeZone: "America/New_York" },
  { id: "los-angeles", latitude: 34.05, longitude: -118.24, timeZone: "America/Los_Angeles" },
] as const;

export type CityId = (typeof CITIES)[number]["id"];

export interface City {
  id: CityId;
  latitude: number;
  longitude: number;
  timeZone: string;
}

// 代碼缺少或無法辨識時使用台北（清單第一筆）
export function resolveCity(id: string | null | undefined): City {
  return CITIES.find((city) => city.id === id) ?? CITIES[0];
}
