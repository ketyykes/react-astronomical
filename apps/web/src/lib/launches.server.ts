import z from "zod";

const LAUNCHES_URL =
  "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=30&mode=normal&hide_recent_previous=true";
const FETCH_TIMEOUT_MS = 5000;
const CACHE_TTL_MS = 30 * 60_000;
const RETRY_COOLDOWN_MS = 5 * 60_000;

export interface Launch {
  id: string;
  name: string;
  rocket: string;
  mission: string | null;
  missionDescription: string | null;
  // 軌道縮寫，例如 LEO、GTO
  orbit: string | null;
  provider: string;
  pad: string;
  location: string;
  countryCode: string | null;
  net: Date;
  // 來源的時間精度縮寫，例如 SEC、MIN、DAY、M
  precision: string;
  // 來源的狀態縮寫，例如 Go、TBD
  status: string;
  webcastLive: boolean;
}

export interface LaunchData {
  launches: Launch[];
  updatedAt: Date;
}

const responseSchema = z.object({ results: z.array(z.unknown()) });

const launchSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    net: z.iso.datetime(),
    net_precision: z.object({ abbrev: z.string() }),
    status: z.object({ abbrev: z.string() }),
    webcast_live: z.boolean(),
    launch_service_provider: z.object({ name: z.string() }),
    rocket: z.object({ configuration: z.object({ full_name: z.string() }) }),
    mission: z
      .object({
        name: z.string(),
        description: z.string().nullable(),
        orbit: z.object({ abbrev: z.string() }).nullable(),
      })
      .nullable(),
    pad: z.object({
      name: z.string(),
      country: z.object({ alpha_2_code: z.string() }).nullable(),
      location: z.object({ name: z.string() }),
    }),
  })
  .transform((record): Launch => ({
    id: record.id,
    name: record.name,
    rocket: record.rocket.configuration.full_name,
    mission: record.mission?.name ?? null,
    missionDescription: record.mission?.description ?? null,
    orbit: record.mission?.orbit?.abbrev ?? null,
    provider: record.launch_service_provider.name,
    pad: record.pad.name,
    location: record.pad.location.name,
    countryCode: record.pad.country?.alpha_2_code ?? null,
    net: new Date(record.net),
    precision: record.net_precision.abbrev,
    status: record.status.abbrev,
    webcastLive: record.webcast_live,
  }));

function parseLaunches(body: unknown): Launch[] {
  const launches = responseSchema.parse(body).results.flatMap((record) => {
    const result = launchSchema.safeParse(record);
    return result.success ? [result.data] : [];
  });
  if (launches.length === 0) {
    throw new Error("No valid launch records");
  }
  return launches;
}

// Workers 的 fetch 另外接受 cf 選項；Node.js 會忽略
interface WorkersRequestInit extends RequestInit {
  cf: { cacheEverything: boolean; cacheTtlByStatus: Record<string, number> };
}

async function fetchLaunches(now: Date): Promise<LaunchData> {
  const init: WorkersRequestInit = {
    headers: { Accept: "application/json", "User-Agent": "skywell" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    // JSON 預設不進邊緣快取，cacheTtlByStatus 也不會自動開啟，需要 cacheEverything
    cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 1800, "400-599": 0 } },
  };
  // 測試以 LAUNCH_API_URL 指向假伺服器；Workers 未設定時 process.env 沒有這個值，使用正式來源
  const response = await fetch(process.env.LAUNCH_API_URL ?? LAUNCHES_URL, init);
  if (!response.ok) {
    throw new Error(`Launch source responded with ${response.status}`);
  }
  // 邊緣快取的回應可能已存放一段時間（秒），沒有 Age 時視為剛取得
  const age = Number(response.headers.get("Age")) || 0;
  return {
    launches: parseLaunches(await response.json()),
    updatedAt: new Date(now.getTime() - age * 1000),
  };
}

/**
 * 在記憶體保留最近一次成功的資料：存活時間內直接使用，過期後更新，失敗則沿用舊資料並進入冷卻。
 *
 * Workers 不允許跨請求使用 I/O 物件，因此只共用解析後的資料，不共用進行中的 promise。
 */
function createCachedLoader<T>(load: (now: Date) => Promise<T>) {
  let cached: { value: T; loadedAt: number } | null = null;
  let retryAt = 0;

  return async (now: Date): Promise<T | null> => {
    const time = now.getTime();
    const isFresh = cached !== null && time - cached.loadedAt < CACHE_TTL_MS;
    if (isFresh || time < retryAt) {
      return cached?.value ?? null;
    }

    // 有舊資料時先進入冷卻，更新期間的其他請求直接用舊資料，不會重複請求來源。
    // 沒有舊資料時不擋，否則首次載入期間的其他請求都會拿不到資料
    if (cached) {
      retryAt = time + RETRY_COOLDOWN_MS;
    }
    try {
      cached = { value: await load(now), loadedAt: time };
    } catch (error) {
      console.error("Failed to refresh cached data", error);
      retryAt = time + RETRY_COOLDOWN_MS;
    }
    return cached?.value ?? null;
  };
}

// 測試以此建立互不影響的快取；其他地方一律使用 getLaunchData
export function createLaunchLoader() {
  const loadLaunches = createCachedLoader(fetchLaunches);

  return (now = new Date()): Promise<LaunchData | null> => loadLaunches(now);
}

export const getLaunchData = createLaunchLoader();
