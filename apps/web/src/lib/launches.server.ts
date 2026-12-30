import { createCachedLoader, fetchSource } from "@/lib/cached-source";
import {
  createLaunchSchedule,
  getLaunchesUrl,
  LAUNCHES_CACHE_TTL_MS,
  parseLaunches,
  type LaunchData,
} from "@/lib/launches";

async function fetchLaunches(now: Date): Promise<LaunchData> {
  // 測試以 LAUNCH_API_URL 指向假伺服器；Workers 未設定時 process.env 沒有這個值，使用正式來源
  const response = await fetchSource(
    process.env.LAUNCH_API_URL ?? getLaunchesUrl(now),
    LAUNCHES_CACHE_TTL_MS,
  );
  // 邊緣快取的回應可能已存放一段時間（秒），沒有 Age 時視為剛取得
  const age = Number(response.headers.get("Age")) || 0;
  return {
    launches: parseLaunches(await response.json()),
    updatedAt: new Date(now.getTime() - age * 1000),
  };
}

// 測試以此建立互不影響的快取；其他地方一律使用 getLaunchData
export function createLaunchLoader() {
  const loadLaunches = createCachedLoader(fetchLaunches, LAUNCHES_CACHE_TTL_MS);

  return (now = new Date()): Promise<LaunchData | null> => loadLaunches(now);
}

export const getLaunchData = createLaunchLoader();

export async function getLaunchSchedule(now: Date) {
  return createLaunchSchedule(await getLaunchData(now), now);
}
