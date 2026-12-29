import { CLEAR_CLOUD_COVER, CLOUDY_CLOUD_COVER } from "@/lib/astronomy/stargazing.server";
import { getCloudCover, getCloudLayers, type WeatherForecast } from "@/lib/weather.server";

import type { Spot } from "./sightings.server";

// 預報把 2,000 公尺以下的雲算成低雲
const LOW_CLOUD_TOP = 2000;

export interface SightingClouds {
  // 可能擋住太陽的雲量（%）
  cover: number;
  rating: "clear" | "mixed" | "cloudy";
  // 腳下的雲量，只有海拔 2,000 公尺以上的地點才有
  below: number | null;
}

/** 看得到太陽的時刻預報有多少雲；沒有預報時為 null */
export function getSightingClouds(
  { elevation }: Spot,
  time: number,
  forecast: WeatherForecast | null,
): SightingClouds | null {
  const date = new Date(time);
  if (elevation < LOW_CLOUD_TOP) {
    const cover = getCloudCover(forecast, date);
    return cover === null ? null : { cover, rating: getRating(cover), below: null };
  }

  const layers = getCloudLayers(forecast, date);
  if (!layers) return null;
  // 不知道兩層怎麼重疊，視為互相獨立
  const { low, medium, high } = layers;
  const cover = Math.round(100 - ((100 - medium) * (100 - high)) / 100);
  return { cover, rating: getRating(cover), below: low };
}

function getRating(cover: number): SightingClouds["rating"] {
  if (cover < CLEAR_CLOUD_COVER) return "clear";
  return cover < CLOUDY_CLOUD_COVER ? "mixed" : "cloudy";
}
