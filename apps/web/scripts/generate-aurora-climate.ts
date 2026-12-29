// 重新產生極光頁的每月資料 src/lib/aurora/climate.json：
// - clouds：每個地點 1 到 12 月夜間的平均雲量（%），NASA POWER 2001 到 2025 年的統計（CLOUD_AMT_NIGHT）；
//   太陽整個月不落下時沒有數字
// - darkHours：每個月中旬，夜裡太陽低於 12 度幾小時，以 Astronomy Engine 計算
// - season：一晚至少這樣暗 2 小時的期間（MM-DD），整年都有時為 null
// - storms：每個月有多少比例的日子達到磁暴（%），德國 GFZ 的 Kp 指數最近 30 年的統計（CC BY 4.0）；
//   更早的幾十年太陽比較活躍，算進去會高估現在的機會
// 用法：node apps/web/scripts/generate-aurora-climate.ts，再以 vp check --fix 整理格式
// 在需要 proxy 才能連線的環境，前面加上 NODE_USE_ENV_PROXY=1
import { writeFileSync } from "node:fs";

import { Body, Equator, Observer } from "astronomy-engine";
import { runnerImport } from "vite";

const OUTPUT = new URL("../src/lib/aurora/climate.json", import.meta.url);
const POWER_URL = "https://power.larc.nasa.gov/api/temporal/climatology/point";
const KP_URL = "https://kp.gfz.de/app/files/Kp_ap_since_1932.txt";
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

const DAY = 86_400_000;
const HOUR = 3_600_000;
const DEGREE = Math.PI / 180;
// 平年，每一年只差一兩天
const YEAR = 2027;
const DARK_SUN_ALTITUDE = -12;
// 以這個門檻算出的費爾班克斯，和官方的極光季 8 月 21 日到 4 月 21 日只差一天
const MIN_DARK_HOURS = 2;
// 5- 以上是磁暴
const STORM_KP = 4.6;
const STORM_YEARS = 30;

interface Place {
  latitude: number;
  longitude: number;
}

async function request(url: string): Promise<Response> {
  const response = await fetch(url, { headers: { "User-Agent": "skywell" } });
  if (!response.ok) throw new Error(`${url} 回應 ${response.status}`);
  return response;
}

/** 由日期 index（0 是 1 月 1 日）入夜的那一晚，太陽低於 12 度的時數 */
function getDarkHours({ latitude, longitude }: Place, index: number): number {
  // 當地的午夜
  const midnight = new Date(Date.UTC(YEAR, 0, 2) + index * DAY - (longitude / 15) * HOUR);
  const observer = new Observer(latitude, longitude, 0);
  const { dec } = Equator(Body.Sun, midnight, observer, true, true);
  const cosine =
    (Math.sin(DARK_SUN_ALTITUDE * DEGREE) - Math.sin(latitude * DEGREE) * Math.sin(dec * DEGREE)) /
    (Math.cos(latitude * DEGREE) * Math.cos(dec * DEGREE));
  // 整天都比 12 度高或低時沒有交點
  const hourAngle = Math.acos(Math.min(Math.max(cosine, -1), 1)) / DEGREE;
  return 24 - (2 * hourAngle) / 15;
}

const toMonthDay = (index: number) =>
  new Date(Date.UTC(YEAR, 0, 1) + index * DAY).toISOString().slice(5, 10);

function getSeason(hours: number[]): { start: string; end: string } | null {
  const isLong = (index: number) => hours.at(index % 365)! >= MIN_DARK_HOURS;
  const start = hours.findIndex((_, index) => isLong(index) && !isLong(index + 364));
  const end = hours.findIndex((_, index) => isLong(index) && !isLong(index + 1));
  return start === -1 ? null : { start: toMonthDay(start), end: toMonthDay(end) };
}

async function getClouds({ latitude, longitude }: Place): Promise<(number | null)[]> {
  const query = new URLSearchParams({
    parameters: "CLOUD_AMT_NIGHT",
    community: "RE",
    longitude: String(longitude),
    latitude: String(latitude),
    format: "JSON",
  });
  const response = await request(`${POWER_URL}?${query}`);
  const { properties } = (await response.json()) as {
    properties: { parameter: { CLOUD_AMT_NIGHT: Record<string, number> } };
  };
  return MONTHS.map((month) => {
    const cloud = properties.parameter.CLOUD_AMT_NIGHT[month];
    // 缺值是 -999
    return cloud < 0 ? null : Math.round(cloud);
  });
}

/** 每個月達到磁暴的日子占多少（%），取最近 30 個完整的年份 */
async function getStormDays(): Promise<{ years: [number, number]; percent: number[] }> {
  const text = await (await request(KP_URL)).text();
  // 每 3 小時一筆：年、月、日……第 8 欄是 Kp，缺值為 -1
  const highest = new Map<string, number>();
  for (const line of text.split("\n")) {
    const fields = line.trim().split(/\s+/);
    if (line.startsWith("#") || fields.length < 8) continue;
    const kp = Number(fields[7]);
    if (kp < 0) continue;
    const date = fields.slice(0, 3).join("-");
    highest.set(date, Math.max(highest.get(date) ?? 0, kp));
  }
  const lastYear = new Date().getUTCFullYear() - 1;
  const days = [...highest].map(([date, kp]) => {
    const [year, month] = date.split("-").map(Number);
    return { year, month, isStorm: kp > STORM_KP };
  });
  const firstYear = lastYear - STORM_YEARS + 1;
  const complete = days.filter(({ year }) => year >= firstYear && year <= lastYear);
  return {
    years: [firstYear, lastYear],
    percent: MONTHS.map((_, index) => {
      const inMonth = complete.filter(({ month }) => month === index + 1);
      return Math.round((inMonth.filter(({ isStorm }) => isStorm).length / inMonth.length) * 100);
    }),
  };
}

const { module } = await runnerImport<typeof import("../src/lib/aurora/places")>(
  new URL("../src/lib/aurora/places.ts", import.meta.url).pathname,
);

const places: Record<
  string,
  {
    clouds: (number | null)[];
    darkHours: number[];
    season: { start: string; end: string } | null;
  }
> = {};
for (const place of module.AURORA_PLACES) {
  const hours = Array.from({ length: 365 }, (_, index) => getDarkHours(place, index));
  places[place.id] = {
    clouds: await getClouds(place),
    // 取到小數一位，最長的夜才比得出來
    darkHours: MONTHS.map((_, month) => {
      const middle = (Date.UTC(YEAR, month, 15) - Date.UTC(YEAR, 0, 1)) / DAY;
      return Math.round(hours[middle] * 10) / 10;
    }),
    season: getSeason(hours),
  };
  console.log(place.id, JSON.stringify(places[place.id]));
}
const storms = await getStormDays();
console.log("磁暴", JSON.stringify(storms));
writeFileSync(OUTPUT, `${JSON.stringify({ storms, places })}\n`);
