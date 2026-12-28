import { createCachedLoader } from "@/lib/cached-source";
import {
  createLaunchSchedule,
  LAUNCHES_CACHE_TTL_MS,
  LAUNCHES_URL,
  parseLaunches,
  type LaunchData,
} from "@/lib/launches";

const FETCH_TIMEOUT_MS = 10_000;

async function fetchLaunches(now: Date): Promise<LaunchData> {
  // 不加自訂標頭，否則會觸發 CORS 預檢
  const response = await fetch(LAUNCHES_URL, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) {
    throw new Error(`Source responded with ${response.status}: ${LAUNCHES_URL}`);
  }
  return { launches: parseLaunches(await response.json()), updatedAt: now };
}

const loadLaunches = createCachedLoader(fetchLaunches, LAUNCHES_CACHE_TTL_MS);

let pending: ReturnType<typeof loadLaunches> | null = null;

/** 由瀏覽器直接向來源取得發射時程；拿不到時為 null */
export async function loadBrowserSchedule(now: Date) {
  // 取得期間離開再回來時沿用同一個請求，避免浪費訪客的額度
  pending ??= loadLaunches(now).finally(() => {
    pending = null;
  });
  return createLaunchSchedule(await pending, now);
}
