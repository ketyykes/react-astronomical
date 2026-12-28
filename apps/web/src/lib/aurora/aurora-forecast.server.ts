import { type AuroraMap, parseAuroraMap } from "@/lib/aurora/aurora-map.server";
import {
  getCurrentKp,
  getPeakKp,
  type KpPeriod,
  parseKpForecast,
} from "@/lib/aurora/kp-forecast.server";
import { type AuroraNight, getAuroraNights } from "@/lib/aurora/nights.server";
import { type Outlook, parseOutlook } from "@/lib/aurora/outlook.server";
import type { AuroraPlace } from "@/lib/aurora/places";
import { createCachedLoader, fetchSource } from "@/lib/cached-source";
import { getLocalDate } from "@/lib/format-time";

// 公開 API 在來源失效時也會附上這個網址
export const KP_URL =
  "https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json";
const MAP_URL = "https://services.swpc.noaa.gov/json/ovation_aurora_latest.json";
const OUTLOOK_URL = "https://services.swpc.noaa.gov/text/27-day-outlook.txt";

const HOUR = 3_600_000;
// 觀測每 3 小時更新；最後一筆觀測太舊時，預報也已過時
const KP_MAX_AGE_MS = 12 * HOUR;
const KP_CACHE_TTL_MS = 10 * 60_000;
const MAP_CACHE_TTL_MS = 10 * 60_000;
const OUTLOOK_CACHE_TTL_MS = 6 * HOUR;
// 機率模型只代表觀測後約一小時的情形，來源正常時每幾分鐘更新
const MAP_MAX_AGE_MS = 3 * HOUR;
// 展望每週更新，容許錯過一次
const OUTLOOK_MAX_AGE_MS = 14 * 24 * HOUR;

export interface KpForecast {
  // 向來源取得資料的時間；來源沒有提供發布時間
  updatedAt: Date;
  // 從大約 7 天前到 3 天後，每 3 小時一筆
  periods: KpPeriod[];
  // 目前的時段；資料有缺口時為 null
  current: KpPeriod | null;
  // 從現在到預報結束最高的一筆
  peak: KpPeriod | null;
}

// 取不到、格式不符或過舊的來源為 null
export interface AuroraForecast {
  kp: KpForecast | null;
  map: AuroraMap | null;
  // 只含世界時今天以後的日期
  outlook: Outlook | null;
  nights: AuroraNight[];
}

async function fetchKpForecast(now: Date) {
  // 測試以 AURORA_*_URL 指向假伺服器；Workers 未設定時使用正式來源
  const response = await fetchSource(process.env.AURORA_KP_URL ?? KP_URL, KP_CACHE_TTL_MS);
  // 邊緣快取的回應可能已存放一段時間（秒），沒有 Age 時視為剛取得
  const age = Number(response.headers.get("Age")) || 0;
  return {
    periods: parseKpForecast(await response.json()),
    updatedAt: new Date(now.getTime() - age * 1000),
  };
}

async function fetchAuroraMap(): Promise<AuroraMap> {
  const response = await fetchSource(process.env.AURORA_MAP_URL ?? MAP_URL, MAP_CACHE_TTL_MS);
  return parseAuroraMap(await response.json());
}

async function fetchOutlook(): Promise<Outlook> {
  // fetchSource 的 Accept 是 JSON，但來源不檢查，純文字照常回傳
  const response = await fetchSource(
    process.env.AURORA_OUTLOOK_URL ?? OUTLOOK_URL,
    OUTLOOK_CACHE_TTL_MS,
  );
  return parseOutlook(await response.text());
}

function selectKp(
  data: Awaited<ReturnType<typeof fetchKpForecast>> | null,
  now: Date,
): KpForecast | null {
  const observedUntil = data?.periods.filter(({ status }) => status === "observed").at(-1)?.end;
  // 取得時間不能判斷新舊：來源停更時仍會正常回應
  if (!data || !observedUntil || now.getTime() - observedUntil.getTime() > KP_MAX_AGE_MS) {
    return null;
  }
  return {
    ...data,
    current: getCurrentKp(data.periods, now),
    peak: getPeakKp(data.periods, now, data.periods.at(-1)!.end),
  };
}

function selectMap(map: AuroraMap | null, now: Date): AuroraMap | null {
  const isOutdated = map && now.getTime() - map.observedAt.getTime() > MAP_MAX_AGE_MS;
  return isOutdated ? null : map;
}

function selectOutlook(outlook: Outlook | null, now: Date): Outlook | null {
  if (!outlook || now.getTime() - outlook.issuedAt.getTime() > OUTLOOK_MAX_AGE_MS) {
    return null;
  }
  const today = getLocalDate(now, "UTC");
  return { ...outlook, days: outlook.days.filter(({ date }) => date >= today) };
}

// 測試以此建立互不影響的快取；其他地方一律使用 getAuroraForecast
export function createAuroraForecastLoader() {
  const loadKp = createCachedLoader(fetchKpForecast, KP_CACHE_TTL_MS);
  const loadMap = createCachedLoader(fetchAuroraMap, MAP_CACHE_TTL_MS);
  const loadOutlook = createCachedLoader(fetchOutlook, OUTLOOK_CACHE_TTL_MS);

  return async (now: Date, place: AuroraPlace): Promise<AuroraForecast> => {
    const [kpData, map, outlook] = await Promise.all([loadKp(now), loadMap(now), loadOutlook(now)]);
    const kp = selectKp(kpData, now);
    return {
      kp,
      map: selectMap(map, now),
      outlook: selectOutlook(outlook, now),
      nights: getAuroraNights(now, place, kp?.periods ?? null),
    };
  };
}

/** 目前與三天的 Kp、極光機率地圖、27 天展望，以及指定地點接下來三晚的條件 */
export const getAuroraForecast = createAuroraForecastLoader();
