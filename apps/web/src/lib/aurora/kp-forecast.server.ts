import z from "zod";

const HOUR = 3_600_000;
const PERIOD_MS = 3 * HOUR;
// 沒有涵蓋現在的時段時，最近一筆觀測結束後這段時間內仍視為目前
const MAX_OBSERVED_AGE_MS = 6 * HOUR;

export const STORM_SCALES = ["G1", "G2", "G3", "G4", "G5"] as const;
// observed 已觀測；estimated 為今天的推估值，包含今天還沒到的時段；predicted 為明天以後的預報
export const KP_STATUSES = ["observed", "estimated", "predicted"] as const;

export type StormScale = (typeof STORM_SCALES)[number];
export type KpStatus = (typeof KP_STATUSES)[number];

export interface KpPeriod {
  start: Date;
  end: Date;
  kp: number;
  status: KpStatus;
  // 來源標示的磁暴等級，未達磁暴為 null
  stormScale: StormScale | null;
}

const recordSchema = z.object({
  // 沒有時區標記，但代表世界時
  time_tag: z.iso
    .datetime({ local: true })
    .transform((time) => new Date(`${time}Z`))
    .pipe(z.date()),
  kp: z.number().min(0).max(9),
  observed: z.enum(KP_STATUSES),
  noaa_scale: z.enum(STORM_SCALES).nullable(),
});

/** 解析 NOAA 每 3 小時一筆的 Kp，依時間排列；格式不符時拋出錯誤 */
export function parseKpForecast(body: unknown): KpPeriod[] {
  const periods = z
    .array(recordSchema)
    .min(1)
    .parse(body)
    .map(({ time_tag: start, kp, observed, noaa_scale }) => ({
      start,
      end: new Date(start.getTime() + PERIOD_MS),
      kp,
      status: observed,
      stormScale: noaa_scale,
    }));
  if (periods.some(({ start }, index) => index > 0 && start < periods[index - 1].end)) {
    throw new Error("Kp periods overlap or are out of order");
  }
  return periods;
}

/** 涵蓋現在的時段；有缺口時改用最近一筆已觀測的，太舊則為 null */
export function getCurrentKp(periods: KpPeriod[], now: Date): KpPeriod | null {
  const current = periods.find(({ start, end }) => start <= now && now < end);
  if (current) {
    return current;
  }
  const latest = periods.filter(({ status, end }) => status === "observed" && end <= now).at(-1);
  if (!latest || now.getTime() - latest.end.getTime() > MAX_OBSERVED_AGE_MS) {
    return null;
  }
  return latest;
}

/** 與 from 到 to 重疊的時段中 Kp 最高的一筆，同樣高時取最早的；沒有重疊為 null */
export function getPeakKp(periods: KpPeriod[], from: Date, to: Date): KpPeriod | null {
  let peak: KpPeriod | null = null;
  for (const period of periods) {
    if (period.start < to && period.end > from && period.kp > (peak?.kp ?? -1)) {
      peak = period;
    }
  }
  return peak;
}
