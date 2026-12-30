// 重新產生各城市 2100 年以前看得到的日全食與日環食 src/lib/astronomy/central-eclipses.json，時刻是當地遮得最多的時候。
// 越久以後，地球自轉的快慢越難預測，因此把城市往東、往西移動 0.25 度（相當於自轉差 1 分鐘）再算一次：
// 結果不同表示城市在全食帶或環食帶的界線附近，就停止，要人工判斷
// 用法：node apps/web/scripts/generate-central-eclipses.ts，再以 vp check --fix 整理格式
import { writeFileSync } from "node:fs";

import { EclipseKind, Observer, SearchLocalSolarEclipse } from "astronomy-engine";

const { CITIES }: typeof import("../src/lib/cities") = await import(
  new URL("../src/lib/cities.ts", import.meta.url).href
);

const DAY = 86_400_000;
const FROM = Date.UTC(2026, 0, 1);
const TO = Date.UTC(2101, 0, 1);
const SHIFT = 0.25;

/** 太陽在地平線上時看得到的類型；全食或環食時太陽在地平線下的不算 */
function getKind(latitude: number, longitude: number, from: Date) {
  const { kind, peak } = SearchLocalSolarEclipse(from, new Observer(latitude, longitude, 0));
  const isCentral = kind === EclipseKind.Total || kind === EclipseKind.Annular;
  return { time: peak.time.date, kind: isCentral && peak.altitude > 0 ? kind : null };
}

const data = Object.fromEntries(
  CITIES.map(({ id, latitude, longitude }) => {
    const found: { kind: string; time: string }[] = [];
    let from = new Date(FROM);
    for (;;) {
      const { time, kind } = getKind(latitude, longitude, from);
      if (time.getTime() >= TO) break;
      const before = new Date(time.getTime() - 2 * DAY);
      for (const shift of [-SHIFT, SHIFT]) {
        if (getKind(latitude, longitude + shift, before).kind !== kind) {
          throw new Error(`${id} ${time.toISOString()} 在界線附近，類型無法確定`);
        }
      }
      if (kind) found.push({ kind, time: `${time.toISOString().slice(0, 19)}Z` });
      from = new Date(time.getTime() + 20 * DAY);
    }
    return [id, found];
  }),
);
writeFileSync(
  new URL("../src/lib/astronomy/central-eclipses.json", import.meta.url),
  JSON.stringify(data),
);
console.log(JSON.stringify(data));
