import { readFileSync } from "node:fs";

// NOAA 三種極光資料的假來源，內容是 aurora-samples.json 裡 2026-12-28 的真實回應，只平移日期。
// 單元測試與 source-server.ts 共用；後者由 Node.js 直接執行，因此以讀檔取代匯入 JSON

interface KpRecord {
  time_tag: string;
  kp: number;
  observed: string;
  noaa_scale: string | null;
}

interface Samples {
  capturedOn: string;
  kpForecast: KpRecord[];
  // values 由東經 0 度起每度一個機率，連續相同的寫成「機率*個數」；全為 0 的緯度省略
  aurora: { dataFormat: string; type: string; rows: { latitude: number; values: string }[] };
  outlook: string[];
}

const DAY = 86_400_000;
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

export const samples: Samples = JSON.parse(
  readFileSync(new URL("./aurora-samples.json", import.meta.url), "utf8"),
);

/** 樣本的 12 月 28 日對應到 now 當天（UTC） */
function getDayShift(now: Date) {
  return Math.floor(now.getTime() / DAY) * DAY - Date.parse(samples.capturedOn);
}

/** 與來源相同：已結束的時段為觀測，今天（UTC）其餘的為推估，明天以後為預報 */
function getKpStatus(start: Date, now: Date) {
  if (start.getTime() + 3 * 3_600_000 <= now.getTime()) return "observed";
  return Math.floor(start.getTime() / DAY) <= Math.floor(now.getTime() / DAY)
    ? "estimated"
    : "predicted";
}

/** 3 小時 Kp；樣本 23、24 日有真實的磁暴，另把隔天 12 時與 15 時的預報改為磁暴 */
export function createKpForecast(now: Date): KpRecord[] {
  const shift = getDayShift(now);
  const storms: Record<string, { kp: number; noaa_scale: string }> = {
    "2026-12-29T12:00:00": { kp: 5.33, noaa_scale: "G1" },
    "2026-12-29T15:00:00": { kp: 6.67, noaa_scale: "G3" },
  };
  return samples.kpForecast.map((record) => {
    const start = new Date(Date.parse(`${record.time_tag}Z`) + shift);
    return {
      ...record,
      ...storms[record.time_tag],
      time_tag: start.toISOString().slice(0, 19),
      observed: getKpStatus(start, now),
    };
  });
}

/** 機率模型；getValue 可換掉樣本的機率 */
export function createAuroraMap(
  now: Date,
  getValue?: (longitude: number, latitude: number) => number,
) {
  const rows = new Map(
    samples.aurora.rows.map(({ latitude, values }) => [
      latitude,
      values.split(" ").flatMap((run) => {
        const [value, count = 1] = run.split("*").map(Number);
        return Array<number>(count).fill(value);
      }),
    ]),
  );
  const coordinates: number[][] = [];
  for (let longitude = 0; longitude < 360; longitude += 1) {
    for (let latitude = -90; latitude <= 90; latitude += 1) {
      const value = getValue?.(longitude, latitude) ?? rows.get(latitude)?.[longitude] ?? 0;
      coordinates.push([longitude, latitude, value]);
    }
  }
  const formatTime = (minutes: number) =>
    `${new Date(now.getTime() + minutes * 60_000).toISOString().slice(0, 16)}:00Z`;
  return {
    "Observation Time": formatTime(-10),
    "Forecast Time": formatTime(50),
    "Data Format": samples.aurora.dataFormat,
    coordinates,
    type: samples.aurora.type,
  };
}

/** 27 天展望，樣本在 12 月 21 日發布 */
export function createOutlook(now: Date): string {
  const shift = getDayShift(now);
  return samples.outlook
    .join("\n")
    .replaceAll(/(\d{4}) ([A-Z][a-z]{2}) (\d{2})/g, (_, year, month, day) => {
      const date = new Date(Date.UTC(Number(year), MONTHS.indexOf(month), Number(day)) + shift);
      const [newYear, newMonth, newDay] = date.toISOString().slice(0, 10).split("-");
      return `${newYear} ${MONTHS[Number(newMonth) - 1]} ${newDay}`;
    });
}
