// 重新產生 2026–2035 年二十四節氣的時刻 src/lib/astronomy/solar-terms.json：
// 每一年依序是小寒、大寒到冬至，離該年 1 月 1 日 0 時（世界時）幾分鐘；台灣時間的元旦前後沒有節氣，不會跨年
// 逐一搜尋會用掉伺服器約 2 毫秒，因此預先以 Astronomy Engine 算好，和中央氣象署的日曆資料表相差不到 1 分鐘
// 用法：node apps/web/scripts/generate-solar-terms.ts，再以 vp check --fix 整理格式
import { writeFileSync } from "node:fs";

import { SearchSunLongitude } from "astronomy-engine";

const FIRST_YEAR = 2026;
const LAST_YEAR = 2035;
const MINUTE = 60_000;
const DAY = 86_400_000;
const TERM_DAYS = 365.2422 / 24;

/** 小寒的太陽黃經是 285 度，之後每 15 度一個節氣 */
function getTerms(year: number): number[] {
  const start = Date.UTC(year, 0, 1);
  return Array.from({ length: 24 }, (_, index) => {
    const event = SearchSunLongitude(
      (285 + index * 15) % 360,
      new Date(start + index * TERM_DAYS * DAY),
      20,
    );
    if (!event) throw new Error(`找不到 ${year} 年第 ${index + 1} 個節氣`);
    return Math.round((event.date.getTime() - start) / MINUTE);
  });
}

const years: Record<string, number[]> = {};
for (let year = FIRST_YEAR; year <= LAST_YEAR; year += 1) years[year] = getTerms(year);
writeFileSync(
  new URL("../src/lib/astronomy/solar-terms.json", import.meta.url),
  JSON.stringify(years),
);
