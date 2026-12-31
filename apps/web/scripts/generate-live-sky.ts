// 重新產生首頁即時星空的資料 src/assets/sky/：stars.bin（亮於 6 等的恆星）與 milky-way.webp（銀河）
// 先下載下列檔案，再於儲存庫任一位置執行：
// node apps/web/scripts/generate-live-sky.ts <stars.6.json> <milkyway_2020_4k_print.jpg>
// - stars.6.json：d3-celestial，https://github.com/ofrohn/d3-celestial/tree/master/data
//   （BSD-3-Clause，授權見 src/lib/astronomy/star-data.LICENSE）
// - milkyway_2020_4k_print.jpg：NASA 科學視覺化工作室 Deep Star Maps 2020（Ernie Wright，
//   資料來自 Hipparcos-2、Tycho-2 與 Gaia DR2），https://svs.gsfc.nasa.gov/4851/。
//   等距圓柱投影、J2000 赤道座標，赤經 0 度在中央、往左遞增
// 需要 ImageMagick 的 convert（含 WebP 支援）
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

// 與 src/lib/live-sky/stars.ts 相同
const STAR_BYTES = 6;

interface Star {
  properties: { mag: number; bv: string };
  geometry: { coordinates: [number, number] };
}

const [starsPath, milkyWayPath] = process.argv.slice(2).map((path) => resolve(path));
const output = fileURLToPath(new URL("../src/assets/sky/", import.meta.url));
mkdirSync(output, { recursive: true });

const { features } = JSON.parse(readFileSync(starsPath, "utf8")) as { features: Star[] };
features.sort((a, b) => a.properties.mag - b.properties.mag);
const view = new DataView(new ArrayBuffer(features.length * STAR_BYTES));
const clampByte = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
for (const [index, { properties, geometry }] of features.entries()) {
  const [ra, dec] = geometry.coordinates;
  const offset = index * STAR_BYTES;
  view.setUint16(offset, Math.round((((ra + 360) % 360) / 360) * 65535), true);
  view.setInt16(offset + 2, Math.round((dec / 90) * 32767), true);
  view.setUint8(offset + 4, clampByte((properties.mag + 2) * 30));
  // 沒有色指數的星當作與太陽相近的顏色
  view.setUint8(offset + 5, clampByte((Number(properties.bv || 0.6) + 0.4) * 100));
}
writeFileSync(`${output}stars.bin`, Buffer.from(view.buffer));

execFileSync("convert", [milkyWayPath, "-strip", `${output}milky-way.webp`]);
for (const name of ["stars.bin", "milky-way.webp"]) {
  console.log(name, Math.round(statSync(output + name).size / 1024), "KB");
}
