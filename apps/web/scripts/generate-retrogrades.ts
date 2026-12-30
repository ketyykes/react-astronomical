// 重新產生 2026–2035 年的行星逆行期間 src/lib/astronomy/retrogrades-data.json
// 2034 年底起金星沒有下一次、2035 年 10 月起整個區塊不顯示，在那之前要把下面的年份往後延
// 在儲存庫任一位置執行：node apps/web/scripts/generate-retrogrades.ts，再以 vp check --fix 整理資料檔的格式
import { writeFileSync } from "node:fs";

import { Body, Ecliptic, GeoVector } from "astronomy-engine";

import type { RetrogradeRecord } from "../src/lib/astronomy/retrogrades.server";

const DAY = 86_400_000;
const START = Date.parse("2025-06-01T00:00:00Z");
const END = Date.parse("2036-12-31T00:00:00Z");
// 逆行結束在這之後、開始在 2036 年以前的才列入
const FIRST_END = Date.parse("2026-01-01T00:00:00Z");
const LAST_START = Date.parse("2036-01-01T00:00:00Z");
const MINUTE = 60_000;

const PLANETS = {
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
} as const;

/** 由地心看的視黃經每天改變幾度；逆行時為負值 */
function getSpeed(body: Body, time: number): number {
  const getLongitude = (at: number) => Ecliptic(GeoVector(body, new Date(at), true)).elon;
  const change = getLongitude(time + DAY / 4) - getLongitude(time - DAY / 4);
  return (((change + 540) % 360) - 180) * 2;
}

/** 速度變號的時刻，二分到 1 分鐘以內 */
function findStation(body: Body, from: number, to: number): number {
  const isRetrograde = getSpeed(body, from) < 0;
  let [low, high] = [from, to];
  while (high - low > MINUTE) {
    const middle = (low + high) / 2;
    if (getSpeed(body, middle) < 0 === isRetrograde) low = middle;
    else high = middle;
  }
  return Math.round(high / MINUTE) * MINUTE;
}

const format = (time: number) => `${new Date(time).toISOString().slice(0, 16)}Z`;

const records = Object.entries(PLANETS).flatMap(([planet, body]) => {
  const found: RetrogradeRecord[] = [];
  let start: number | null = null;
  for (let time = START; time < END; time += DAY) {
    const before = getSpeed(body, time) < 0;
    const after = getSpeed(body, time + DAY) < 0;
    if (before === after) continue;
    const station = findStation(body, time, time + DAY);
    if (after) {
      start = station;
    } else if (start !== null && station > FIRST_END && start < LAST_START) {
      found.push({
        planet: planet as RetrogradeRecord["planet"],
        start: format(start),
        end: format(station),
      });
    }
  }
  return found;
});
records.sort((a, b) => a.start.localeCompare(b.start));

writeFileSync(
  new URL("../src/lib/astronomy/retrogrades-data.json", import.meta.url),
  `${JSON.stringify(records, null, 2)}\n`,
);
