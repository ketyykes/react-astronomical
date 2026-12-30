import { invjday, propagate, twoline2satrec } from "satellite.js";
import z from "zod";

import type { StationId } from "@/lib/astronomy/station";
import { createCachedLoader, fetchSource } from "@/lib/cached-source";

const ISS_TLE_URL = "https://api.wheretheiss.at/v1/satellites/25544/tles";
// 夢天艙固定停靠在天宮上。天和艙（48274）的根數有時是未來時間的預報，不適合用來推算
const TIANGONG_TLE_URL = "https://tle.ivanstanojevic.me/api/tle/54216";
const CACHE_TTL_MS = 6 * 60 * 60_000;
// 根數時間超過這個期限後，推算的時刻不再可信
const MAX_AGE_MS = 7 * 24 * 60 * 60_000;
// 根數時間理應在過去，只容許一天的誤差
const MAX_LEAD_MS = 24 * 60 * 60_000;
// TLE 每行固定 69 個字元；末端被截斷時仍可能算得出位置，但結果是錯的
const TLE_LINE_LENGTH = 69;

export interface IssOrbit {
  line1: string;
  line2: string;
  // 根數時間
  epoch: Date;
}

// 行末的檢查碼是前面所有數字相加（減號算 1）後的個位數
function hasValidChecksum(line: string) {
  let sum = 0;
  for (const character of line.slice(0, -1)) {
    sum += character === "-" ? 1 : Number(character) || 0;
  }
  return String(sum % 10) === line.at(-1);
}

const tleLineSchema = z.string().length(TLE_LINE_LENGTH).refine(hasValidChecksum);

const orbitSchema = z.object({
  line1: tleLineSchema.startsWith("1 "),
  line2: tleLineSchema.startsWith("2 "),
});

// 損壞的根數會讓之後的計算得到 NaN 而看似沒有過境，因此先試算一次位置，不合理就拋錯
function parseOrbit(body: unknown, now: Date): IssOrbit {
  const { line1, line2 } = orbitSchema.parse(body);
  const satellite = twoline2satrec(line1, line2);
  const epoch = invjday(satellite.jdsatepoch);

  const position = propagate(satellite, epoch)?.position;
  if (!position || ![position.x, position.y, position.z].every(Number.isFinite)) {
    throw new Error("Orbit elements cannot be propagated");
  }
  const age = now.getTime() - epoch.getTime();
  if (age < -MAX_LEAD_MS || age > MAX_AGE_MS) {
    throw new Error(`Orbit epoch is out of range: ${epoch.toISOString()}`);
  }
  return { line1, line2, epoch };
}

// 測試以環境變數指向假伺服器；Workers 未設定時使用正式來源
const getSourceUrl: Record<StationId, () => string> = {
  iss: () => process.env.ISS_TLE_URL ?? ISS_TLE_URL,
  tiangong: () => process.env.TIANGONG_TLE_URL ?? TIANGONG_TLE_URL,
};

// 測試以此建立互不影響的快取；其他地方一律使用 getStationOrbit
export function createOrbitLoader(station: StationId) {
  const loadOrbit = createCachedLoader(async (now) => {
    const response = await fetchSource(getSourceUrl[station](), CACHE_TTL_MS);
    return parseOrbit(await response.json(), now);
  }, CACHE_TTL_MS);

  // 沒有資料或根數過舊時回傳 null，代表無法預報
  return async (now = new Date()): Promise<IssOrbit | null> => {
    const orbit = await loadOrbit(now);
    if (!orbit || now.getTime() - orbit.epoch.getTime() > MAX_AGE_MS) {
      return null;
    }
    return orbit;
  };
}

const orbitLoaders = { iss: createOrbitLoader("iss"), tiangong: createOrbitLoader("tiangong") };

export function getStationOrbit(station: StationId, now?: Date): Promise<IssOrbit | null> {
  return orbitLoaders[station](now);
}
