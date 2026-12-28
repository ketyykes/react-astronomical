import z from "zod";

import { CONTACT_USER_AGENT, createCachedLoader, fetchSource } from "@/lib/cached-source";
import type { City, CityId } from "@/lib/cities";

const WEATHER_URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact";
const HOUR = 3_600_000;
// 來源規定北歐以外的相同請求至少相隔 3 小時（預報每 6 小時更新），即使 Expires 更早。
// 同一段時間也用在 Cloudflare 的邊緣快取，過期後由 Cloudflare 以 If-Modified-Since 詢問是否有更新
const MIN_CACHE_TTL_MS = 3 * HOUR;
/** 天氣只是次要資訊的頁面最多等這麼久 */
export const QUICK_WAIT_MS = 1000;

export interface WeatherForecast {
  // 來源更新預報的時刻
  updatedAt: Date;
  // 總雲量（%），以整點的毫秒時間為鍵，只有逐時資料
  clouds: Map<number, number>;
}

const responseSchema = z.object({
  properties: z.object({
    meta: z.object({ updated_at: z.iso.datetime() }),
    timeseries: z.array(z.unknown()),
  }),
});

interface ForecastEntry {
  time?: unknown;
  data?: {
    instant?: { details?: { cloud_area_fraction?: unknown } };
    // 約兩天半後改為每 6 小時一筆，那些項目沒有這個欄位
    next_1_hours?: unknown;
  };
}

// 略過不是逐時或格式不符的項目；沒有任何可用項目時拋出錯誤
function parseForecast(body: unknown): WeatherForecast {
  const { meta, timeseries } = responseSchema.parse(body).properties;
  const clouds = new Map<number, number>();

  // 將近一百筆，直接檢查只要 zod 的幾十分之一時間
  for (const entry of timeseries as (ForecastEntry | null)[]) {
    const time = Date.parse(String(entry?.time));
    const cloud = entry?.data?.instant?.details?.cloud_area_fraction;
    if (
      entry?.data?.next_1_hours &&
      !Number.isNaN(time) &&
      typeof cloud === "number" &&
      cloud >= 0 &&
      cloud <= 100
    ) {
      clouds.set(time, cloud);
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
    CONTACT_USER_AGENT,
  );
  if (response.status === 203) {
    console.warn(`Weather source version is deprecated: ${baseUrl}`);
  }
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

/**
 * 最多等 QUICK_WAIT_MS，逾時為 null，之後的頁面再重新取得。
 * 計時器不必取消：啟動時的預先渲染（workers/warm-up.ts）不能使用 clearTimeout，會拋出錯誤
 */
export async function waitBriefly<T>(promise: Promise<T>): Promise<T | null> {
  const timeout = new Promise<null>((resolve) => {
    setTimeout(() => resolve(null), QUICK_WAIT_MS);
  });
  return Promise.race([promise, timeout]);
}

/** 某時刻的預報雲量（%），取當時所在整點的數值；沒有資料或超出逐時預報的範圍時為 null */
export function getCloudCover(forecast: WeatherForecast | null, time: Date): number | null {
  return forecast?.clouds.get(Math.floor(time.getTime() / HOUR) * HOUR) ?? null;
}
