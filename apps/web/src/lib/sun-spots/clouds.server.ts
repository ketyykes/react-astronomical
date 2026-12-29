import { CLEAR_CLOUD_COVER, CLOUDY_CLOUD_COVER } from "@/lib/astronomy/stargazing.server";
import { getCloudCover, type WeatherForecast } from "@/lib/weather.server";

export interface SightingClouds {
  // 總雲量（%）
  cover: number;
  rating: "clear" | "mixed" | "cloudy";
}

/** 看得到太陽的時刻預報有多少雲，標準和觀星天氣相同；沒有預報時為 null */
export function getSightingClouds(
  time: number,
  forecast: WeatherForecast | null,
): SightingClouds | null {
  const cover = getCloudCover(forecast, new Date(time));
  if (cover === null) return null;
  if (cover < CLEAR_CLOUD_COVER) return { cover, rating: "clear" };
  return { cover, rating: cover < CLOUDY_CLOUD_COVER ? "mixed" : "cloudy" };
}
