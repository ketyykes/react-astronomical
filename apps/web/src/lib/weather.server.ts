import z from "zod";

import { CONTACT_USER_AGENT, createCachedLoader, fetchSource } from "@/lib/cached-source";
import type { City } from "@/lib/cities";

const WEATHER_URL = "https://api.met.no/weatherapi/locationforecast/2.0/compact";
const HOUR = 3_600_000;
// 來源規定北歐以外的相同請求至少相隔 3 小時（預報每 6 小時更新），即使 Expires 更早。
// 同一段時間也用在 Cloudflare 的邊緣快取，過期後由 Cloudflare 以 If-Modified-Since 詢問是否有更新
const MIN_CACHE_TTL_MS = 3 * HOUR;
/** 天氣只是次要資訊的頁面最多等這麼久，取得預報時傳入 maxWaitMs */
export const QUICK_WAIT_MS = 1000;

type Place = Pick<City, "latitude" | "longitude">;

export interface WeatherForecast {
  // 來源更新預報的時刻
  updatedAt: Date;
  // 總雲量（%），以整點的毫秒時間為鍵，只有逐時資料；取整數，畫面上的數字才會和判斷標準相符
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

const isCloudCover = (value: unknown): value is number =>
  typeof value === "number" && value >= 0 && value <= 100;

/**
 * 只從文字裡取出時刻與雲量，時間約為解析整份 JSON 的四分之一；一頁要比較十幾個地點時，差距有好幾毫秒。
 * 依賴來源目前的寫法（每一項以 time 開頭），任何一項看不懂就回傳 null，改為解析整份 JSON
 */
function scanForecast(text: string): WeatherForecast | null {
  const [head, ...entries] = text.split('{"time":"');
  // 有項目的寫法不同，或內容不完整
  if (text.split('"time"').length - 1 !== entries.length || !text.trimEnd().endsWith("]}}")) {
    return null;
  }
  const updatedAt = Date.parse(/"updated_at":"([^"]+)"/.exec(head)?.[1] ?? "");
  const clouds = new Map<number, number>();
  for (const entry of entries) {
    const time = Date.parse(entry.slice(0, entry.indexOf('"')));
    // 後面要緊接逗號或大括號，才不會把科學記號讀成別的數字
    const cloud = Number(/"cloud_area_fraction":([\d.]+)(?=[,}])/.exec(entry)?.[1]);
    if (!entry.includes('"next_1_hours"')) continue;
    if (Number.isNaN(time) || !isCloudCover(cloud)) return null;
    clouds.set(time, Math.round(cloud));
  }
  return Number.isNaN(updatedAt) || clouds.size === 0
    ? null
    : { updatedAt: new Date(updatedAt), clouds };
}

// 略過不是逐時或格式不符的項目；沒有任何可用項目時拋出錯誤
function parseForecast(text: string): WeatherForecast {
  const scanned = scanForecast(text);
  if (scanned) return scanned;

  const { meta, timeseries } = responseSchema.parse(JSON.parse(text)).properties;
  const clouds = new Map<number, number>();
  // 將近一百筆，直接檢查只要 zod 的幾十分之一時間
  for (const entry of timeseries as (ForecastEntry | null)[]) {
    const time = Date.parse(String(entry?.time));
    const cloud = entry?.data?.instant?.details?.cloud_area_fraction;
    if (entry?.data?.next_1_hours && !Number.isNaN(time) && isCloudCover(cloud)) {
      clouds.set(time, Math.round(cloud));
    }
  }
  if (clouds.size === 0) {
    throw new Error("No valid hourly forecast");
  }
  return { updatedAt: new Date(meta.updated_at), clouds };
}

// 來源的條款要求座標最多 4 位小數，超過時可能拒絕
const toCoordinate = (degrees: number) => Number(degrees.toFixed(4));

async function fetchForecast({ latitude, longitude }: Place, now: Date) {
  // 測試以 WEATHER_API_URL 指向假伺服器；Workers 未設定時使用正式來源
  const baseUrl = process.env.WEATHER_API_URL ?? WEATHER_URL;
  const response = await fetchSource(
    `${baseUrl}?lat=${toCoordinate(latitude)}&lon=${toCoordinate(longitude)}`,
    MIN_CACHE_TTL_MS,
    CONTACT_USER_AGENT,
  );
  if (response.status === 203) {
    console.warn(`Weather source version is deprecated: ${baseUrl}`);
  }
  // 邊緣快取的回應可能早已過了 Expires，沒有 Expires 時為 NaN，都以最短時間為準
  const remaining = Date.parse(response.headers.get("Expires") ?? "") - now.getTime();
  return {
    forecast: parseForecast(await response.text()),
    ttlMs: remaining > MIN_CACHE_TTL_MS ? remaining : MIN_CACHE_TTL_MS,
  };
}

function createPlaceLoader(place: Place) {
  return createCachedLoader(
    (now) => fetchForecast(place, now),
    ({ ttlMs }) => ttlMs,
  );
}

// 測試以此建立互不影響的快取；其他地方一律使用 getForecast
export function createForecastLoader() {
  const loaders = new Map<string, ReturnType<typeof createPlaceLoader>>();

  return async (
    place: Place,
    now = new Date(),
    maxWaitMs?: number,
  ): Promise<WeatherForecast | null> => {
    const key = `${place.latitude},${place.longitude}`;
    let load = loaders.get(key);
    if (!load) {
      load = createPlaceLoader(place);
      loaders.set(key, load);
    }
    return (await load(now, maxWaitMs))?.forecast ?? null;
  };
}

export const getForecast = createForecastLoader();

/** 某時刻的預報雲量（%），取當時所在整點的數值；沒有資料或超出逐時預報的範圍時為 null */
export function getCloudCover(forecast: WeatherForecast | null, time: Date): number | null {
  return forecast?.clouds.get(Math.floor(time.getTime() / HOUR) * HOUR) ?? null;
}
