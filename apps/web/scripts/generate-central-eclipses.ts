// 重新產生各城市 2200 年以前看得到的日全食與日環食 src/lib/astronomy/central-eclipses.json，時刻是當地遮得最多的時候。
// 越久以後，地球自轉的快慢越難預測，因此把城市往東、往西移動再算一次，0.25 度相當於差 1 分鐘：
// 結果不同時 isCertain 為 false，表示城市在全食帶或環食帶的界線附近，例如 2151 年的倫敦
// 用法：node apps/web/scripts/generate-central-eclipses.ts，再以 vp check --fix 整理格式
import { writeFileSync } from "node:fs";

import { EclipseKind, Observer, SearchLocalSolarEclipse } from "astronomy-engine";

import { CITIES } from "../src/lib/cities";

const DAY = 86_400_000;
const FROM = Date.UTC(2026, 0, 1);
const TO = Date.UTC(2200, 0, 1);
/** 自轉可能差幾分鐘：2100 年以前 1 分鐘，之後 2 分鐘 */
const getShift = (time: Date) => (time.getUTCFullYear() < 2100 ? 1 : 2) * 0.25;

/** 太陽在地平線上時看得到的類型；全食或環食時太陽在地平線下的不算 */
function getKind(latitude: number, longitude: number, from: Date) {
  const { kind, peak } = SearchLocalSolarEclipse(from, new Observer(latitude, longitude, 0));
  const isCentral = kind === EclipseKind.Total || kind === EclipseKind.Annular;
  return { time: peak.time.date, kind: isCentral && peak.altitude > 0 ? kind : null };
}

const data = Object.fromEntries(
  CITIES.map(({ id, latitude, longitude }) => {
    const found: { kind: string; time: string; isCertain: boolean }[] = [];
    let from = new Date(FROM);
    for (;;) {
      const { time, kind } = getKind(latitude, longitude, from);
      if (time.getTime() >= TO) break;
      const before = new Date(time.getTime() - 2 * DAY);
      const shift = getShift(time);
      const kinds = [
        kind,
        getKind(latitude, longitude - shift, before).kind,
        getKind(latitude, longitude + shift, before).kind,
      ];
      const central = kinds.find((item) => item !== null);
      if (central) {
        const isCertain = kinds.every((item) => item === central);
        found.push({ kind: central, time: `${time.toISOString().slice(0, 19)}Z`, isCertain });
      }
      from = new Date(time.getTime() + 20 * DAY);
    }
    return [id, found];
  }),
);
writeFileSync(
  new URL("../src/lib/astronomy/central-eclipses.json", import.meta.url),
  JSON.stringify(data),
);
console.log(JSON.stringify(data, null, 1));
