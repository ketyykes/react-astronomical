import { CLEAR_CLOUD_COVER, CLOUDY_CLOUD_COVER } from "@/lib/astronomy/stargazing.server";
import { getCloudCover, type WeatherForecast } from "@/lib/weather.server";

const HOUR = 3_600_000;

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
  // 取最近的整點
  const cover = getCloudCover(forecast, new Date(time + HOUR / 2));
  if (cover === null) return null;
  if (cover < CLEAR_CLOUD_COVER) return { cover, rating: "clear" };
  return { cover, rating: cover < CLOUDY_CLOUD_COVER ? "mixed" : "cloudy" };
}

// 逐時的雲量預報大約有兩天半，超過兩天的可能還沒有
const FORECAST_START_MS = 48 * HOUR;
const FORECAST_END_MS = 72 * HOUR;

/** 那個時刻有沒有可能已經有雲量預報，沒有時不必向來源請求 */
export function mayHaveForecast(time: number, now: Date): boolean {
  const wait = time - now.getTime();
  return wait > -HOUR && wait < FORECAST_END_MS;
}

/** 日子還早，之後才會有預報 */
export function isForecastPending(time: number, now: Date): boolean {
  return time - now.getTime() > FORECAST_START_MS;
}
