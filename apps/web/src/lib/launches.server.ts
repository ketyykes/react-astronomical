import z from "zod";

import { createCachedLoader, fetchSource } from "@/lib/cached-source";
import { getNextLaunch, getUpcomingLaunches } from "@/lib/launch-time";

const LAUNCHES_URL =
  "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=30&mode=normal&hide_recent_previous=true";
const CACHE_TTL_MS = 30 * 60_000;

export interface Launch {
  id: string;
  rocket: string;
  mission: string | null;
  missionDescription: string | null;
  // 軌道縮寫，例如 LEO、GTO
  orbit: string | null;
  provider: string;
  location: string;
  net: Date;
  // 來源的時間精度縮寫，例如 SEC、MIN、DAY、M
  precision: string;
  // 來源的狀態縮寫，例如 Go、TBD
  status: string;
}

export interface LaunchData {
  launches: Launch[];
  updatedAt: Date;
}

const responseSchema = z.object({ results: z.array(z.unknown()) });

const launchSchema = z
  .object({
    id: z.string(),
    net: z.iso.datetime(),
    net_precision: z.object({ abbrev: z.string() }),
    status: z.object({ abbrev: z.string() }),
    launch_service_provider: z.object({ name: z.string() }),
    rocket: z.object({ configuration: z.object({ name: z.string() }) }),
    mission: z
      .object({
        name: z.string(),
        description: z.string().nullable(),
        orbit: z.object({ abbrev: z.string() }).nullable(),
      })
      .nullable(),
    pad: z.object({ location: z.object({ name: z.string() }) }),
  })
  .transform((record): Launch => ({
    id: record.id,
    rocket: record.rocket.configuration.name,
    mission: record.mission?.name ?? null,
    missionDescription: record.mission?.description ?? null,
    orbit: record.mission?.orbit?.abbrev ?? null,
    provider: record.launch_service_provider.name,
    location: record.pad.location.name,
    net: new Date(record.net),
    precision: record.net_precision.abbrev,
    status: record.status.abbrev,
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

async function fetchLaunches(now: Date): Promise<LaunchData> {
  // 測試以 LAUNCH_API_URL 指向假伺服器；Workers 未設定時 process.env 沒有這個值，使用正式來源
  const response = await fetchSource(process.env.LAUNCH_API_URL ?? LAUNCHES_URL, CACHE_TTL_MS);
  // 邊緣快取的回應可能已存放一段時間（秒），沒有 Age 時視為剛取得
  const age = Number(response.headers.get("Age")) || 0;
  return {
    launches: parseLaunches(await response.json()),
    updatedAt: new Date(now.getTime() - age * 1000),
  };
}

// 測試以此建立互不影響的快取；其他地方一律使用 getLaunchData
export function createLaunchLoader() {
  const loadLaunches = createCachedLoader(fetchLaunches, CACHE_TTL_MS);

  return (now = new Date()): Promise<LaunchData | null> => loadLaunches(now);
}

export const getLaunchData = createLaunchLoader();

/** 尚未完成的發射與其中的下一次；來源沒有可用資料時為 null */
export async function getLaunchSchedule(now: Date) {
  const data = await getLaunchData(now);
  const upcoming = data ? getUpcomingLaunches(data.launches, now) : [];
  // 來源失效太久時，舊資料可能全部過期，視同沒有資料
  if (!data || upcoming.length === 0) {
    return null;
  }
  return { upcoming, next: getNextLaunch(upcoming, now), updatedAt: data.updatedAt };
}
