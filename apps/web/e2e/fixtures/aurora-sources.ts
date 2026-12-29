import { readFileSync } from "node:fs";

// NOAA 極光資料的假來源：Kp 預報、機率模型與展望是 aurora-samples.json 裡 2026-12-28 的真實回應，只平移日期；
// 每分鐘的推估與太空天氣訊息依相同的格式產生。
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

/** 過去 6 小時每分鐘的 Kp 推估；數值和 Kp 預報裡同一個時段相同，兩小時前短暫到過 4 */
export function createNowcast(now: Date) {
  const periods = createKpForecast(now);
  return Array.from({ length: 360 }, (_, index) => {
    const time = new Date(Math.floor(now.getTime() / 60_000) * 60_000 - (359 - index) * 60_000);
    const period = periods.filter(({ time_tag }) => new Date(`${time_tag}Z`) <= time).at(-1)!;
    const estimated_kp = index === 239 ? 4 : period.kp;
    return {
      time_tag: time.toISOString().slice(0, 19),
      kp_index: Math.round(estimated_kp),
      estimated_kp,
      kp: "1Z",
    };
  });
}

// 例如 2026 Dec 29 0650 UTC
function formatAlertTime(date: Date): string {
  const [day, time] = date.toISOString().split("T");
  const [year, month, dayOfMonth] = day.split("-");
  return `${year} ${MONTHS[Number(month) - 1]} ${dayOfMonth} ${time.slice(0, 5).replace(":", "")} UTC`;
}

/** 太空天氣訊息：一則生效到 6 小時後的 Kp 4 預警、已經結束的 Kp 5 預警，以及達到 Kp 4 的通知 */
export function createAlerts(now: Date) {
  const at = (hours: number) => new Date(now.getTime() + hours * 3_600_000);
  const createMessage = (code: string, issued: Date, lines: string[]) => ({
    product_id: code,
    issue_datetime: issued.toISOString().replace("T", " ").replace("Z", ""),
    message: [
      `Space Weather Message Code: ${code}`,
      "Serial Number: 5474",
      `Issue Time: ${formatAlertTime(issued)}`,
      "",
      ...lines,
      "",
      "NOAA Space Weather Scale descriptions can be found at",
      "www.swpc.noaa.gov/noaa-scales-explanation",
    ].join("\r\n"),
  });
  return [
    createMessage("ALTK04", at(-2), [
      "ALERT: Geomagnetic K-index of 4 ",
      `Threshold Reached: ${formatAlertTime(at(-2))}`,
      "Active Warning: YES",
    ]),
    createMessage("WARK04", at(-3), [
      "WARNING: Geomagnetic K-index of 4 expected ",
      `Valid From: ${formatAlertTime(at(-3))}`,
      `Valid To: ${formatAlertTime(at(6))}`,
      "Warning Conditions: Onset",
    ]),
    createMessage("WARK05", at(-30), [
      "WARNING: Geomagnetic K-index of 5 expected ",
      `Valid From: ${formatAlertTime(at(-30))}`,
      `Valid To: ${formatAlertTime(at(-20))}`,
      "Noaa Scale: G1 - Minor",
    ]),
  ];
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
