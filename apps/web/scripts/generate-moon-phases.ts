// 重新產生月相的時刻與滿月的距離 src/lib/astronomy/moon-phases.json：
// - first：第一筆（新月）的時刻，1970 年起的分鐘數
// - offsets：1900 到 2100 年每一次新月、上弦、滿月、下弦，和平均週期相差幾分鐘
// - fullMoons：2026 到 2050 年的滿月。first 是第一次滿月在 offsets 的位置，distances 依序是離地球中心幾公里，
//   supers 是 distances 裡的超級月亮
// 頁面一次要用十幾筆，逐筆搜尋在冷啟動時會超過 Workers 的運算時間，因此預先以 Astronomy Engine 算好
// 用法：node apps/web/scripts/generate-moon-phases.ts，再以 vp check --fix 整理格式
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { Body, GeoVector, KM_PER_AU, NextLunarApsis, SearchLunarApsis } from "astronomy-engine";
import { runnerImport } from "vite";

const { module } = await runnerImport<typeof import("./search-moon-phase")>(
  fileURLToPath(new URL("search-moon-phase.ts", import.meta.url)),
);
const { searchMoonPhase } = module;

const OUTPUT = new URL("../src/lib/astronomy/moon-phases.json", import.meta.url);
const MINUTE = 60_000;
const DAY = 86_400_000;
const LAST_TIME = Date.UTC(2101, 1, 15);
const SYNODIC_MONTH_MINUTES = 29.530588861 * 1440;

/** 每一次朔弦望，第一筆是 1900 年以前最後一次新月 */
function getQuarters(): number[] {
  const minutes: number[] = [];
  let time = searchMoonPhase(0, new Date(Date.UTC(1899, 11, 1)));
  while (time < LAST_TIME) {
    minutes.push(Math.round(time / MINUTE));
    // 相鄰兩次相隔 6 到 9 天
    time = searchMoonPhase((minutes.length % 4) * 90, new Date(time + 5 * DAY));
  }
  return minutes;
}

/** 近地點與遠地點，由早到晚 */
function getApsides(from: number, to: number) {
  const apsides: { time: number; distanceKm: number; isPerigee: boolean }[] = [];
  let apsis = SearchLunarApsis(new Date(from));
  while (apsis.time.date.getTime() < to) {
    const { time, dist_km: distanceKm, kind } = apsis;
    apsides.push({ time: time.date.getTime(), distanceKm, isPerigee: kind === 0 });
    apsis = NextLunarApsis(apsis);
  }
  return apsides;
}

/** 從 2026 年前最後一次滿月，到 2050 年後第一次 */
function getFullMoons(quarters: number[]) {
  const from = Date.UTC(2025, 11, 1);
  const to = Date.UTC(2051, 0, 31);
  const apsides = getApsides(from - 40 * DAY, to + 40 * DAY);
  const getNearest = (time: number, isPerigee: boolean) =>
    apsides
      .filter((apsis) => apsis.isPerigee === isPerigee)
      .reduce((a, b) => (Math.abs(b.time - time) < Math.abs(a.time - time) ? b : a)).distanceKm;

  const first = quarters.findIndex((minutes, index) => index % 4 === 2 && minutes * MINUTE >= from);
  const distances: number[] = [];
  const supers: number[] = [];
  for (let index = first; quarters[index] * MINUTE <= to; index += 4) {
    const time = quarters[index] * MINUTE;
    const distanceKm = GeoVector(Body.Moon, new Date(time), false).Length() * KM_PER_AU;
    const apogee = getNearest(time, false);
    // 在那一圈軌道的遠地點與近地點之間，達到 90% 以上就是超級月亮；
    // 和 Fred Espenak 的清單一樣算到小數第三位，2047 年 2 月 10 日是 0.89997
    const closeness = (apogee - distanceKm) / (apogee - getNearest(time, true));
    if (Math.round(closeness * 1000) >= 900) supers.push(distances.length);
    distances.push(Math.round(distanceKm));
  }
  return { first, distances, supers };
}

const quarters = getQuarters();
const [first] = quarters;
const offsets = quarters.map(
  (minutes, index) => minutes - first - Math.round((index * SYNODIC_MONTH_MINUTES) / 4),
);
writeFileSync(OUTPUT, JSON.stringify({ first, offsets, fullMoons: getFullMoons(quarters) }));
console.log(`${quarters.length} 個時刻，最大的差 ${Math.max(...offsets.map(Math.abs))} 分`);
