const FETCH_TIMEOUT_MS = 5000;
// MET Norway 與 NASA JPL 的使用條款要求標示產品名稱、版本與聯絡方式
export const CONTACT_USER_AGENT = "Skywell/1.0 (+https://github.com/ketyykes/react-astronomical)";
export const RETRY_COOLDOWN_MS = 5 * 60_000;

// Workers 的 fetch 另外接受 cf 選項；Node.js 會忽略
interface WorkersRequestInit extends RequestInit {
  cf: { cacheEverything: boolean; cacheTtlByStatus: Record<string, number> };
}

/** 向外部來源請求 JSON，逾時或狀態不是 2xx 時拋出錯誤。來源要求聯絡方式時，userAgent 傳入 CONTACT_USER_AGENT */
export async function fetchSource(
  url: string,
  cacheTtlMs: number,
  userAgent = "skywell",
): Promise<Response> {
  const init: WorkersRequestInit = {
    headers: { Accept: "application/json", "User-Agent": userAgent },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    // JSON 預設不進邊緣快取，cacheTtlByStatus 也不會自動開啟，需要 cacheEverything
    cf: {
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": cacheTtlMs / 1000, "400-599": 0 },
    },
  };
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`Source responded with ${response.status}: ${url}`);
  }
  return response;
}

/**
 * 在記憶體保留最近一次成功的資料：存活時間內直接使用，過期後更新，失敗則沿用舊資料並進入冷卻。
 * 存活時間由來源的回應決定時，ttlMs 傳入從資料取得存活時間的函式。
 *
 * 只是次要資訊的頁面可以傳入 maxWaitMs：等到這個時間就先用手上的資料，之後的冷卻期間不再等待；
 * 沒有傳入的呼叫不受影響。計時器不取消，因為啟動時的預先渲染（workers/warm-up.ts）呼叫 clearTimeout 會拋出錯誤。
 *
 * Workers 不允許跨請求使用 I/O 物件，因此只共用解析後的資料，不共用進行中的 promise。
 */
export function createCachedLoader<T>(
  load: (now: Date) => Promise<T>,
  ttlMs: number | ((value: T) => number),
) {
  let cached: { value: T; expiresAt: number } | null = null;
  let retryAt = 0;
  // 來源太慢時，有 maxWaitMs 的呼叫在此之前不再等待
  let slowUntil = 0;

  async function refresh(now: Date) {
    const time = now.getTime();
    try {
      const value = await load(now);
      cached = { value, expiresAt: time + (typeof ttlMs === "function" ? ttlMs(value) : ttlMs) };
    } catch (error) {
      console.error("Failed to refresh cached data", error);
      retryAt = time + RETRY_COOLDOWN_MS;
    }
  }

  return async (now: Date, maxWaitMs?: number): Promise<T | null> => {
    const time = now.getTime();
    const isFresh = cached !== null && time < cached.expiresAt;
    const isSlow = maxWaitMs !== undefined && time < slowUntil;
    if (isFresh || isSlow || time < retryAt) {
      return cached?.value ?? null;
    }

    // 有舊資料時先進入冷卻，更新期間的其他請求直接用舊資料，不會重複請求來源。
    // 沒有舊資料時不擋，否則首次載入期間的其他請求都會拿不到資料
    if (cached) {
      retryAt = time + RETRY_COOLDOWN_MS;
    }
    if (maxWaitMs === undefined) {
      await refresh(now);
    } else {
      const timeout = new Promise<true>((resolve) => {
        setTimeout(() => resolve(true), maxWaitMs);
      });
      if (await Promise.race([refresh(now), timeout])) {
        slowUntil = time + RETRY_COOLDOWN_MS;
      }
    }
    return cached?.value ?? null;
  };
}
