import z from "zod";

import { createCachedLoader, fetchSource } from "@/lib/cached-source";

const ISS_TLE_URL = "https://api.wheretheiss.at/v1/satellites/25544/tles";
const CACHE_TTL_MS = 6 * 60 * 60_000;
// 根數時間超過這個期限後，推算的時刻不再可信
const MAX_AGE_MS = 7 * 24 * 60 * 60_000;

export interface IssOrbit {
  line1: string;
  line2: string;
  // 根數時間
  epoch: Date;
}

const orbitSchema = z
  .object({
    line1: z.string().startsWith("1 "),
    line2: z.string().startsWith("2 "),
    // 以秒計的 Unix 時間
    tle_timestamp: z.number().positive(),
  })
  .transform((record): IssOrbit => ({
    line1: record.line1,
    line2: record.line2,
    epoch: new Date(record.tle_timestamp * 1000),
  }));

async function fetchIssOrbit(): Promise<IssOrbit> {
  // 測試以 ISS_TLE_URL 指向假伺服器；Workers 未設定時使用正式來源
  const response = await fetchSource(process.env.ISS_TLE_URL ?? ISS_TLE_URL, CACHE_TTL_MS);
  return orbitSchema.parse(await response.json());
}

// 測試以此建立互不影響的快取；其他地方一律使用 getIssOrbit
export function createIssOrbitLoader() {
  const loadOrbit = createCachedLoader(fetchIssOrbit, CACHE_TTL_MS);

  // 沒有資料或根數過舊時回傳 null，代表無法預報
  return async (now = new Date()): Promise<IssOrbit | null> => {
    const orbit = await loadOrbit(now);
    if (!orbit || now.getTime() - orbit.epoch.getTime() > MAX_AGE_MS) {
      return null;
    }
    return orbit;
  };
}

export const getIssOrbit = createIssOrbitLoader();
