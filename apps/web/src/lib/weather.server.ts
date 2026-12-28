import z from "zod";

import { createCachedLoader, fetchSource } from "@/lib/cached-source";
import type { City, CityId } from "@/lib/cities";

const WEATHER_URL = "https://api.met.no/weatherapi/locationforecast/2.0/complete";
const HOUR = 3_600_000;
// 來源規定北歐以外的相同請求至少相隔 3 小時（預報每 6 小時更新），即使 Expires 更早
const MIN_CACHE_TTL_MS = 3 * HOUR;

// 雲量（%），低、中、高雲會互相重疊，不能相加
export interface CloudCover {
  total: number;
  low: number;
  medium: number;
  high: number;
}

export interface WeatherForecast {
  // 來源更新預報的時刻
  updatedAt: Date;
  // 以整點的毫秒時間為鍵，只有逐時資料
  clouds: Map<number, CloudCover>;
}

const responseSchema = z.object({
  properties: z.object({
    meta: z.object({ updated_at: z.iso.datetime() }),
    timeseries: z.array(z.unknown()),
  }),
});

const percentSchema = z.number().min(0).max(100);

const hourSchema = z.object({
  time: z.iso.datetime(),
  data: z.object({
    instant: z.object({
      details: z.object({
        cloud_area_fraction: percentSchema,
        cloud_area_fraction_low: percentSchema,
        cloud_area_fraction_medium: percentSchema,
        cloud_area_fraction_high: percentSchema,
      }),
    }),
    // 約兩天半後改為每 6 小時一筆，那些項目沒有這個欄位
    next_1_hours: z.object({}),
  }),
});

// 略過不是逐時或格式不符的項目；沒有任何可用項目時拋出錯誤
function parseForecast(body: unknown): WeatherForecast {
  const { meta, timeseries } = responseSchema.parse(body).properties;
  const clouds = new Map<number, CloudCover>();

  for (const entry of timeseries) {
    const result = hourSchema.safeParse(entry);
    if (result.success) {
      const { details } = result.data.data.instant;
      clouds.set(Date.parse(result.data.time), {
        total: details.cloud_area_fraction,
        low: details.cloud_area_fraction_low,
        medium: details.cloud_area_fraction_medium,
        high: details.cloud_area_fraction_high,
      });
    }
  }
  if (clouds.size === 0) {
    throw new Error("No valid hourly forecast");
  }
  return { updatedAt: new Date(meta.updated_at), clouds };
}

async function fetchForecast({ latitude, longitude }: City, now: Date) {
  // 測試以 WEATHER_API_URL 指向假伺服器；Workers 未設定時使用正式來源
  const baseUrl = process.env.WEATHER_API_URL ?? WEATHER_URL;
  const response = await fetchSource(
    `${baseUrl}?lat=${latitude}&lon=${longitude}`,
    MIN_CACHE_TTL_MS,
  );
  // 邊緣快取的回應可能早已過了 Expires，沒有 Expires 時為 NaN，都以最短時間為準
  const remaining = Date.parse(response.headers.get("Expires") ?? "") - now.getTime();
  return {
    forecast: parseForecast(await response.json()),
    ttlMs: remaining > MIN_CACHE_TTL_MS ? remaining : MIN_CACHE_TTL_MS,
  };
}

function createCityLoader(city: City) {
  return createCachedLoader(
    (now) => fetchForecast(city, now),
    ({ ttlMs }) => ttlMs,
  );
}

// 測試以此建立互不影響的快取；其他地方一律使用 getForecast
export function createForecastLoader() {
  const loaders = new Map<CityId, ReturnType<typeof createCityLoader>>();

  return async (city: City, now = new Date()): Promise<WeatherForecast | null> => {
    let load = loaders.get(city.id);
    if (!load) {
      load = createCityLoader(city);
      loaders.set(city.id, load);
    }
    return (await load(now))?.forecast ?? null;
  };
}

export const getForecast = createForecastLoader();

/** 某時刻的預報雲量，取當時所在整點的數值；沒有資料或超出逐時預報的範圍時為 null */
export function getCloudCover(forecast: WeatherForecast | null, time: Date): CloudCover | null {
  return forecast?.clouds.get(Math.floor(time.getTime() / HOUR) * HOUR) ?? null;
}
