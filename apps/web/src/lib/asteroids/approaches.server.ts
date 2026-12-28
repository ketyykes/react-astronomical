import z from "zod";

import { type AsteroidApproach, estimateDiameter } from "@/lib/asteroids/asteroid";
import { CONTACT_USER_AGENT, createCachedLoader, fetchSource } from "@/lib/cached-source";

// 日期以 now 與 +60 表示，網址固定才能重用邊緣快取。文件：https://ssd-api.jpl.nasa.gov/doc/cad.html
export const APPROACHES_URL =
  "https://ssd-api.jpl.nasa.gov/cad.api?dist-max=10LD&date-min=now&date-max=%2B60&sort=date&fullname=true&kind=a";
// 解析程式依據的版本，來源的條款要求每次檢查
const API_VERSION = "1.5";

const MINUTE = 60_000;
const DAY = 86_400_000;
const CACHE_TTL_MS = DAY / 2;
// 每天都會發現新的小行星，太舊的名單會漏掉
const MAX_AGE_MS = 7 * DAY;
// 略長於 fetchSource 的逾時
const MAX_WAIT_MS = 6000;
const WAIT_STEP_MS = 50;

const KM_PER_AU = 149_597_870.7;
const UNIX_EPOCH_JD = 2_440_587.5;
// 來源的時刻是 TDB，比世界時快 69.184 秒（37 個閏秒加上 32.184 秒）
const TDB_OFFSET_MS = 69_184;

export interface ApproachData {
  approaches: AsteroidApproach[];
  updatedAt: Date;
}

const signatureSchema = z.object({ version: z.string() });
// 沒有符合的資料時，來源只回傳 count
const emptySchema = z.object({ count: z.literal(0) });
const tableSchema = z.object({
  fields: z.array(z.string()),
  data: z.array(z.array(z.string().nullable())).min(1),
});

const numberSchema = z.string().trim().min(1).transform(Number).pipe(z.number());
const positiveSchema = numberSchema.pipe(z.number().positive());
const recordSchema = z.object({
  des: z.string().min(1),
  jd: positiveSchema,
  dist: positiveSchema,
  // 可能撞上地球時是 0
  dist_min: numberSchema.pipe(z.number().nonnegative()),
  dist_max: positiveSchema,
  v_rel: positiveSchema,
  // 「天_時:分」，不到一天時省略天數；「< 00:01」是不到 1 分鐘
  t_sigma_f: z.string().regex(/^(< )?(\d+_)?\d{2}:\d{2}$/),
  h: numberSchema.nullable(),
  fullname: z.string(),
});

function parseMinutes(value: string): number {
  const [, days = 0, hours, minutes] = value.match(/(?:(\d+)_)?(\d+):(\d+)$/)!.map(Number);
  return ((days || 0) * 24 + hours) * 60 + minutes;
}

/** 全名是「編號 名字 (暫定編號)」，編號與名字都可能沒有 */
function getName(fullname: string, designation: string): string {
  const match = fullname.trim().match(/^\d*\s*(.*?)\s*(?:\(([^)]+)\))?$/);
  return match?.[1] || match?.[2] || designation;
}

function checkVersion(version: string) {
  if (version === API_VERSION) {
    return;
  }
  if (version.split(".")[0] !== API_VERSION.split(".")[0]) {
    throw new Error(`Unsupported close-approach API version ${version}`);
  }
  console.warn(`Close-approach API version changed from ${API_VERSION} to ${version}`);
}

/** 解析 JPL 的掠過資料，依時刻排列；格式不符時拋出錯誤 */
export function parseApproaches(body: unknown): AsteroidApproach[] {
  checkVersion(z.object({ signature: signatureSchema }).parse(body).signature.version);
  if (emptySchema.safeParse(body).success) {
    return [];
  }

  const { fields, data } = tableSchema.parse(body);
  return data.map((values) => {
    const record = recordSchema.parse(
      Object.fromEntries(fields.map((field, index) => [field, values[index]])),
    );
    const time = (record.jd - UNIX_EPOCH_JD) * DAY - TDB_OFFSET_MS;
    return {
      designation: record.des,
      name: getName(record.fullname, record.des),
      time: new Date(Math.round(time / MINUTE) * MINUTE),
      timeUncertaintyMinutes: parseMinutes(record.t_sigma_f),
      distanceKm: {
        nominal: record.dist * KM_PER_AU,
        min: record.dist_min * KM_PER_AU,
        max: record.dist_max * KM_PER_AU,
      },
      speedKmPerSecond: record.v_rel,
      diameterMeters: record.h === null ? null : estimateDiameter(record.h),
    };
  });
}

async function fetchApproaches(now: Date): Promise<ApproachData> {
  // 測試以 ASTEROID_API_URL 指向假伺服器；Workers 未設定時使用正式來源
  const response = await fetchSource(
    process.env.ASTEROID_API_URL ?? APPROACHES_URL,
    CACHE_TTL_MS,
    CONTACT_USER_AGENT,
  );
  // 邊緣快取的回應可能已存放一段時間（秒），沒有 Age 時視為剛取得
  const age = Number(response.headers.get("Age")) || 0;
  return {
    approaches: parseApproaches(await response.json()),
    updatedAt: new Date(now.getTime() - age * 1000),
  };
}

/** 測試以此建立互不影響的快取；其他地方一律使用 getApproachData */
export function createApproachLoader() {
  const load = createCachedLoader(fetchApproaches, CACHE_TTL_MS);
  let hasLoaded = false;
  let isLoading = false;

  /**
   * 來源規定一次只能有一個請求，因此還沒有資料時，同時進來的請求等第一個完成。
   * Workers 不能跨請求等待同一個 promise，改以各自的計時器檢查；第一個請求中斷時，等到逾時就自己載入
   */
  async function loadOneAtATime(now: Date) {
    for (let waited = 0; !hasLoaded && isLoading && waited < MAX_WAIT_MS; waited += WAIT_STEP_MS) {
      await new Promise((resolve) => setTimeout(resolve, WAIT_STEP_MS));
    }
    isLoading = true;
    try {
      const data = await load(now);
      hasLoaded ||= data !== null;
      return data;
    } finally {
      isLoading = false;
    }
  }

  /** 還沒掠過的小行星；沒有可用的資料時為 null */
  return async (now = new Date()): Promise<ApproachData | null> => {
    const data = await loadOneAtATime(now);
    if (!data || now.getTime() - data.updatedAt.getTime() > MAX_AGE_MS) {
      return null;
    }
    return { ...data, approaches: data.approaches.filter(({ time }) => time >= now) };
  };
}

export const getApproachData = createApproachLoader();
