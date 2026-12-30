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
import {
  getActiveWarnings,
  type KpWarning,
  type Nowcast,
  parseNowcast,
  parseWarnings,
  selectNowcast,
} from "@/lib/aurora/space-weather.server";
import { createCachedLoader, fetchSource } from "@/lib/cached-source";
import { getLocalDate } from "@/lib/format-time";
import { getForecast } from "@/lib/weather.server";

// 公開 API 在來源失效時也會附上這個網址
export const KP_URL =
  "https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json";
const MAP_URL = "https://services.swpc.noaa.gov/json/ovation_aurora_latest.json";
const OUTLOOK_URL = "https://services.swpc.noaa.gov/text/27-day-outlook.txt";
const NOWCAST_URL = "https://services.swpc.noaa.gov/json/planetary_k_index_1m.json";
const ALERTS_URL = "https://services.swpc.noaa.gov/products/alerts.json";

const HOUR = 3_600_000;
// 觀測每 3 小時更新；最後一筆觀測太舊時，預報也已過時
const KP_MAX_AGE_MS = 12 * HOUR;
const KP_CACHE_TTL_MS = 10 * 60_000;
const MAP_CACHE_TTL_MS = 10 * 60_000;
const OUTLOOK_CACHE_TTL_MS = 6 * HOUR;
// 推估每分鐘更新，預警隨時會發布
const NOWCAST_CACHE_TTL_MS = 5 * 60_000;
const ALERTS_CACHE_TTL_MS = 5 * 60_000;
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
  // 現在與過去 6 小時最高的 Kp
  nowcast: Nowcast | null;
  // 還沒結束的 Kp 預警，由高到低
  warnings: KpWarning[] | null;
  map: AuroraMap | null;
  // 只含世界時今天以後的日期
  outlook: Outlook | null;
  // 雲量預報的更新時刻
  weatherUpdatedAt: Date | null;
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

async function fetchNowcast() {
  const response = await fetchSource(
    process.env.AURORA_NOWCAST_URL ?? NOWCAST_URL,
    NOWCAST_CACHE_TTL_MS,
  );
  return parseNowcast(await response.json());
}

async function fetchWarnings(): Promise<KpWarning[]> {
  const response = await fetchSource(
    process.env.AURORA_ALERTS_URL ?? ALERTS_URL,
    ALERTS_CACHE_TTL_MS,
  );
  return parseWarnings(await response.json());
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

function selectOutlook(outlook: Outlook | null, now: Date, kp: KpForecast | null): Outlook | null {
  if (!outlook || now.getTime() - outlook.issuedAt.getTime() > OUTLOOK_MAX_AGE_MS) {
    return null;
  }
  // 三天預報比較新，整天都涵蓋的日子以它為準；最後一天通常只有開頭 3 小時，仍列在展望
  const firstUncovered = kp?.periods.at(-1)?.end.toISOString().slice(0, 10) ?? "";
  const today = getLocalDate(now, "UTC");
  return {
    ...outlook,
    days: outlook.days.filter(({ date }) => date >= today && date >= firstUncovered),
  };
}

// 測試以此建立互不影響的快取；其他地方一律使用 getAuroraForecast
export function createAuroraForecastLoader() {
  const loadKp = createCachedLoader(fetchKpForecast, KP_CACHE_TTL_MS);
  const loadMap = createCachedLoader(fetchAuroraMap, MAP_CACHE_TTL_MS);
  const loadOutlook = createCachedLoader(fetchOutlook, OUTLOOK_CACHE_TTL_MS);
  const loadNowcast = createCachedLoader(fetchNowcast, NOWCAST_CACHE_TTL_MS);
  const loadWarnings = createCachedLoader(fetchWarnings, ALERTS_CACHE_TTL_MS);

  return async (now: Date, place: AuroraPlace): Promise<AuroraForecast> => {
    const [kpData, map, outlook, series, allWarnings, weather] = await Promise.all([
      loadKp(now),
      loadMap(now),
      loadOutlook(now),
      loadNowcast(now),
      loadWarnings(now),
      getForecast(place, now),
    ]);
    const kp = selectKp(kpData, now);
    const nowcast = selectNowcast(series, now);
    const warnings = allWarnings && getActiveWarnings(allWarnings, now);
    return {
      kp,
      nowcast,
      warnings,
      map: selectMap(map, now),
      outlook: selectOutlook(outlook, now, kp),
      weatherUpdatedAt: weather?.updatedAt ?? null,
      nights: getAuroraNights(now, place, kp?.periods ?? null, {
        nowcast,
        warnings: warnings ?? [],
        weather,
      }),
    };
  };
}

/** 現在與三天的 Kp、預警、極光機率地圖、27 天展望，以及指定地點接下來三晚的條件與看得到的機會 */
export const getAuroraForecast = createAuroraForecastLoader();
