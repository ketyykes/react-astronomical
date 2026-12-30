// 重新產生農曆年表 src/lib/astronomy/lunar-years.json：1899 到 2100 年每個農曆年的正月初一、各月大小與閏月，
// 每一年壓成一個整數，格式見 lunar-calendar.ts。
// 以東經 120 度的朔與中氣推算，沒有中氣的月份置閏。和香港天文台 1901 到 2100 年的對照表
// （https://www.hko.gov.hk/tc/gts/time/conversion1_text.htm）逐日比對，2,474 個月首只有 CORRECTIONS 這 4 個不同
// 用法：node apps/web/scripts/generate-lunar-years.ts，再以 vp check --fix 整理格式
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { SearchSunLongitude } from "astronomy-engine";
import { runnerImport } from "vite";

const { module } = await runnerImport<typeof import("./search-moon-phase")>(
  fileURLToPath(new URL("search-moon-phase.ts", import.meta.url)),
);
const { searchMoonPhase } = module;

const OUTPUT = new URL("../src/lib/astronomy/lunar-years.json", import.meta.url);
const DAY = 86_400_000;
const TIME_ZONE_OFFSET = 8 * 3_600_000;
const FIRST_YEAR = 1899;
const LAST_YEAR = 2100;
// 推算的朔日 → 天文台公布的。前三個當時用不同的方法與北京時間；
// 2057 年的朔算出來是午夜後 1 秒，屬於哪一天取決於對地球自轉的預測，各機構可能差一天
const CORRECTIONS: Record<string, string> = {
  "1914-11-18": "1914-11-17",
  "1916-02-04": "1916-02-03",
  "1920-11-11": "1920-11-10",
  "2057-09-29": "2057-09-28",
};

const toDay = (time: number) => Math.floor((time + TIME_ZONE_OFFSET) / DAY);
const toIso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

/** 每一次朔所在的日期（1970 年起的天數） */
function getNewMoons(): number[] {
  const days: number[] = [];
  let time = searchMoonPhase(0, new Date(Date.UTC(FIRST_YEAR - 1, 9, 1)));
  while (time < Date.UTC(LAST_YEAR + 2, 0, 1)) {
    const day = toDay(time);
    const corrected = CORRECTIONS[toIso(day)];
    days.push(corrected ? Date.parse(corrected) / DAY : day);
    time = searchMoonPhase(0, new Date(time + 25 * DAY));
  }
  return days;
}

/** 某一年太陽到達某個黃經的日期 */
function getSolarTerm(year: number, longitude: number): number {
  const start = new Date(Date.UTC(year, 0, 1) + ((longitude + 80) % 360) * DAY);
  const term = SearchSunLongitude(longitude, new Date(start.getTime() - 5 * DAY), 40)!;
  return toDay(term.date.getTime());
}

const newMoons = getNewMoons();
/** 包含某一天的農曆月是第幾個 */
const findMonth = (day: number) => newMoons.findIndex((start) => start > day) - 1;

interface Month {
  start: number;
  length: number;
  number: number;
  isLeap: boolean;
}

/** 從某年冬至所在的十一月，到隔年冬至所在的十一月以前 */
function getMonths(year: number): Month[] {
  const first = findMonth(getSolarTerm(year, 270));
  const last = findMonth(getSolarTerm(year + 1, 270));
  const terms = Array.from({ length: 12 }, (_, index) => {
    const longitude = (300 + index * 30) % 360;
    return getSolarTerm(year + 1, longitude);
  });
  // 兩個冬至之間有 13 個月時，第一個沒有中氣的月是閏月
  let needsLeap = last - first === 13;
  let number = 11;
  return newMoons.slice(first, last).map((start, index) => {
    const next = newMoons[first + index + 1];
    const hasTerm = terms.some((day) => start <= day && day < next);
    const isLeap = index > 0 && needsLeap && !hasTerm;
    if (isLeap) needsLeap = false;
    else if (index > 0) number = (number % 12) + 1;
    return { start, length: next - start, number, isLeap };
  });
}

const months = Array.from({ length: LAST_YEAR - FIRST_YEAR + 2 }, (_, index) =>
  getMonths(FIRST_YEAR - 1 + index),
).flat();
const codes: number[] = [];
for (let year = FIRST_YEAR; year <= LAST_YEAR; year += 1) {
  const first = months.findIndex(
    ({ start, number, isLeap }) => number === 1 && !isLeap && toIso(start).startsWith(`${year}`),
  );
  const next = months.findIndex(
    ({ number, isLeap }, index) => index > first && number === 1 && !isLeap,
  );
  const inYear = months.slice(first, next === -1 ? undefined : next);
  const leapMonth = inYear.find(({ isLeap }) => isLeap)?.number ?? 0;
  const lengths = inYear.reduce((bits, { length }, index) => bits | ((length - 29) << index), 0);
  codes.push(
    ((months[first].start - Date.UTC(year, 0, 21) / DAY) << 17) | (leapMonth << 13) | lengths,
  );
}
writeFileSync(OUTPUT, JSON.stringify(codes));
console.log(`${codes.length} 個農曆年`);
