import z from "zod";

import { CONTACT_USER_AGENT, createCachedLoader, fetchSource } from "@/lib/cached-source";
import type { City } from "@/lib/cities";

const WEATHER_URL = "https://api.met.no/weatherapi/locationforecast/2.0";
const HOUR = 3_600_000;
// 來源規定北歐以外的相同請求至少相隔 3 小時（預報每 6 小時更新），即使 Expires 更早。
// 同一段時間也用在 Cloudflare 的邊緣快取，過期後由 Cloudflare 以 If-Modified-Since 詢問是否有更新
const MIN_CACHE_TTL_MS = 3 * HOUR;
/** 天氣只是次要資訊的頁面最多等這麼久，取得預報時傳入 maxWaitMs */
export const QUICK_WAIT_MS = 1000;

type Place = Pick<City, "latitude" | "longitude">;
// 完整格式多了分層的雲量，資料也大一半，只有需要時才用
type ForecastFormat = "compact" | "complete";

/** 各個高度的雲量（%）：低雲在 2,000 公尺以下，高雲在 5,000 公尺以上，中雲在兩者之間 */
export interface CloudLayers {
  low: number;
  medium: number;
  high: number;
}

export interface WeatherForecast {
  // 來源更新預報的時刻
  updatedAt: Date;
  // 總雲量（%），以整點的毫秒時間為鍵，只有逐時資料；取整數，畫面上的數字才會和判斷標準相符
  clouds: Map<number, number>;
  // 分層的雲量，只有完整格式才有
  layers?: Map<number, CloudLayers>;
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
    instant?: {
      details?: {
        cloud_area_fraction?: unknown;
        cloud_area_fraction_low?: unknown;
        cloud_area_fraction_medium?: unknown;
        cloud_area_fraction_high?: unknown;
      };
    };
    // 約兩天半後改為每 6 小時一筆，那些項目沒有這個欄位
    next_1_hours?: unknown;
  };
}

/** 四捨五入的百分比；格式不符時為 null */
function toPercent(value: unknown): number | null {
  return typeof value === "number" && value >= 0 && value <= 100 ? Math.round(value) : null;
}

// 略過不是逐時或格式不符的項目；沒有任何可用項目時拋出錯誤
function parseForecast(body: unknown): WeatherForecast {
  const { meta, timeseries } = responseSchema.parse(body).properties;
  const clouds = new Map<number, number>();
  const layers = new Map<number, CloudLayers>();

  // 將近一百筆，直接檢查只要 zod 的幾十分之一時間
  for (const entry of timeseries as (ForecastEntry | null)[]) {
    const time = Date.parse(String(entry?.time));
    const details = entry?.data?.instant?.details;
    const cloud = toPercent(details?.cloud_area_fraction);
    if (!entry?.data?.next_1_hours || Number.isNaN(time) || cloud === null) continue;
    clouds.set(time, cloud);

    const low = toPercent(details?.cloud_area_fraction_low);
    const medium = toPercent(details?.cloud_area_fraction_medium);
    const high = toPercent(details?.cloud_area_fraction_high);
    if (low !== null && medium !== null && high !== null) {
      layers.set(time, { low, medium, high });
    }
  }
  if (clouds.size === 0) {
    throw new Error("No valid hourly forecast");
  }
  return { updatedAt: new Date(meta.updated_at), clouds, layers };
}

async function fetchForecast({ latitude, longitude }: Place, format: ForecastFormat, now: Date) {
  // 測試以 WEATHER_API_URL 指向假伺服器；Workers 未設定時使用正式來源
  const baseUrl = process.env.WEATHER_API_URL ?? `${WEATHER_URL}/${format}`;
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

function createPlaceLoader(place: Place, format: ForecastFormat) {
  return createCachedLoader(
    (now) => fetchForecast(place, format, now),
    ({ ttlMs }) => ttlMs,
  );
}

// 測試以此建立互不影響的快取；其他地方一律使用 getForecast 與 getLayeredForecast
export function createForecastLoader(format: ForecastFormat = "compact") {
  const loaders = new Map<string, ReturnType<typeof createPlaceLoader>>();

  return async (
    place: Place,
    now = new Date(),
    maxWaitMs?: number,
  ): Promise<WeatherForecast | null> => {
    const key = `${place.latitude},${place.longitude}`;
    let load = loaders.get(key);
    if (!load) {
      load = createPlaceLoader(place, format);
      loaders.set(key, load);
    }
    return (await load(now, maxWaitMs))?.forecast ?? null;
  };
}

export const getForecast = createForecastLoader();
export const getLayeredForecast = createForecastLoader("complete");

const toHour = (time: Date) => Math.floor(time.getTime() / HOUR) * HOUR;

/** 某時刻的預報雲量（%），取當時所在整點的數值；沒有資料或超出逐時預報的範圍時為 null */
export function getCloudCover(forecast: WeatherForecast | null, time: Date): number | null {
  return forecast?.clouds.get(toHour(time)) ?? null;
}

/** 某時刻各個高度的預報雲量；沒有資料時為 null */
export function getCloudLayers(forecast: WeatherForecast | null, time: Date): CloudLayers | null {
  return forecast?.layers?.get(toHour(time)) ?? null;
}
