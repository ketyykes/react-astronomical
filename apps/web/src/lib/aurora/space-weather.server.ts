import z from "zod";

import type { StormScale } from "./kp-forecast.server";

const MINUTE = 60_000;
// 推估每分鐘更新，停更這麼久就不算現在
const NOWCAST_MAX_AGE_MS = 30 * MINUTE;
// 推估每 3 小時從 0 重新累積，剛開始的這段時間也看前一段的最後幾筆
const NOWCAST_WARM_UP_MS = 60 * MINUTE;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface KpEstimate {
  time: Date;
  kp: number;
}

/** NOAA 每分鐘推估的 Kp，由舊到新，大約涵蓋過去 6 小時 */
export interface Nowcast extends KpEstimate {
  stormScale: StormScale | null;
  // 這段時間裡最高的一筆，同樣高時取最近的
  peak: KpEstimate & { stormScale: StormScale | null };
}

/** NOAA 預期 Kp 會達到某一級的預警 */
export interface KpWarning {
  kp: number;
  stormScale: StormScale | null;
  from: Date;
  until: Date;
}

const messageSchema = z.object({ issue_datetime: z.string(), message: z.string() });

/** NOAA 的磁暴等級；Kp 以三分之一為單位，4.67（5-）已是 G1，8.67（9-）仍是 G4 */
export function getStormScale(kp: number): StormScale | null {
  if (kp > 8.9) return "G5";
  if (kp > 7.6) return "G4";
  if (kp > 6.6) return "G3";
  if (kp > 5.6) return "G2";
  return kp > 4.6 ? "G1" : null;
}

/** 解析每分鐘的 Kp 推估；格式不符時拋出錯誤。將近 360 筆，直接檢查只要 zod 的幾十分之一時間 */
export function parseNowcast(body: unknown): KpEstimate[] {
  if (!Array.isArray(body) || body.length === 0) {
    throw new Error("Kp estimates are missing");
  }
  return body.map((entry: { time_tag?: unknown; estimated_kp?: unknown } | null) => {
    // 沒有時區標記，但代表世界時
    const time = new Date(`${entry?.time_tag}Z`);
    const kp = entry?.estimated_kp;
    if (Number.isNaN(time.getTime()) || typeof kp !== "number" || !(kp >= 0 && kp <= 9)) {
      throw new Error(`Invalid Kp estimate: ${JSON.stringify(entry)}`);
    }
    return { time, kp };
  });
}

/** 現在的 Kp：過去一小時裡最高的推估，太舊時為 null */
export function selectNowcast(series: KpEstimate[] | null, now: Date): Nowcast | null {
  const latest = series?.at(-1);
  if (!series || !latest || now.getTime() - latest.time.getTime() > NOWCAST_MAX_AGE_MS) {
    return null;
  }
  const peak = series.reduce((highest, item) => (item.kp >= highest.kp ? item : highest));
  const kp = Math.max(
    ...series
      .filter(({ time }) => latest.time.getTime() - time.getTime() < NOWCAST_WARM_UP_MS)
      .map((item) => item.kp),
  );
  return {
    time: latest.time,
    kp,
    stormScale: getStormScale(kp),
    peak: { ...peak, stormScale: getStormScale(peak.kp) },
  };
}

// 例如 2026 Dec 29 0650 UTC；看不懂時拋出錯誤
function parseTime(text: string | undefined): Date {
  const match = /^(\d{4}) (\w{3}) (\d{2}) (\d{2})(\d{2}) UTC$/.exec(text?.trim() ?? "");
  if (!match) throw new Error(`Unknown time in a space weather message: ${text}`);
  const [, year, month, day, hours, minutes] = match;
  const monthNumber = String(MONTHS.indexOf(month) + 1).padStart(2, "0");
  return z.coerce.date().parse(`${year}-${monthNumber}-${day}T${hours}:${minutes}:00Z`);
}

/** 由太空天氣訊息取出 Kp 的預警，同一級只留最新的一則；最新的是取消時就沒有。格式不符時拋出錯誤 */
export function parseWarnings(body: unknown): KpWarning[] {
  const latest = new Map<number, { issued: string; warning: KpWarning | null }>();
  for (const { issue_datetime: issued, message } of z.array(messageSchema).parse(body)) {
    const title = /^((?:EXTENDED|CANCEL) )?WARNING: Geomagnetic K-index of (\d)/m.exec(message);
    if (!title) continue;
    const kp = Number(title[2]);
    // 發布時刻都是同一種格式，直接比較文字
    if (latest.has(kp) && latest.get(kp)!.issued >= issued) continue;

    const isCancelled = title[1] === "CANCEL ";
    latest.set(kp, {
      issued,
      warning: isCancelled
        ? null
        : {
            kp,
            stormScale: getStormScale(kp),
            from: parseTime(/^Valid From: (.+)$/m.exec(message)?.[1]),
            until: parseTime(/^(?:Valid To|Now Valid Until): (.+)$/m.exec(message)?.[1]),
          },
    });
  }
  return [...latest.values()].flatMap(({ warning }) => warning ?? []);
}

/** 還沒結束的預警，由高到低 */
export function getActiveWarnings(warnings: KpWarning[], now: Date): KpWarning[] {
  return warnings.filter(({ until }) => until > now).sort((a, b) => b.kp - a.kp);
}
