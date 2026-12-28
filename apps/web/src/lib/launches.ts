import z from "zod";

import { getNextLaunch, getUpcomingLaunches } from "@/lib/launch-time";

// 伺服器與瀏覽器共用
export const LAUNCHES_URL =
  "https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=30&mode=normal&hide_recent_previous=true";
export const LAUNCHES_CACHE_TTL_MS = 30 * 60_000;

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

/** 驗證來源的回應，略過格式不符的項目；沒有任何可用項目時拋出錯誤 */
export function parseLaunches(body: unknown): Launch[] {
  const launches = responseSchema.parse(body).results.flatMap((record) => {
    const result = launchSchema.safeParse(record);
    return result.success ? [result.data] : [];
  });
  if (launches.length === 0) {
    throw new Error("No valid launch records");
  }
  return launches;
}

/** 尚未完成的發射與其中的下一次；沒有可用資料時為 null */
export function createLaunchSchedule(data: LaunchData | null, now: Date) {
  const upcoming = data ? getUpcomingLaunches(data.launches, now) : [];
  // 來源失效太久時，舊資料可能全部過期，視同沒有資料
  if (!data || upcoming.length === 0) {
    return null;
  }
  return { upcoming, next: getNextLaunch(upcoming, now), updatedAt: data.updatedAt };
}

export type LaunchSchedule = NonNullable<ReturnType<typeof createLaunchSchedule>>;
