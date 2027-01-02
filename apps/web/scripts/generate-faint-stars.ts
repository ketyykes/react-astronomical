// 重新產生觀星天氣頁光害比較用的 6 到 7 等恆星；亮於 6 等的在 src/assets/sky/stars.bin
// 下載 d3-celestial 的 stars.8.json 後執行：node apps/web/scripts/generate-faint-stars.ts <stars.8.json>
// https://github.com/ofrohn/d3-celestial/tree/master/data（BSD-3-Clause，授權見 src/lib/astronomy/star-data.LICENSE）
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// 與 src/lib/live-sky/stars.ts 相同
const STAR_BYTES = 6;
// 那個格式最暗只能存到 6.5 等，因此先減去這麼多，與 city-scene.ts 相同
const FAINT_OFFSET = 3;
const RADIANS = Math.PI / 180;
// 舉例的那一刻在天頂的位置（赤經、赤緯），與 city-scene.ts 的 PLACE、TIME 相同
const ZENITH = [261.18, 24.1];

interface Star {
  properties: { mag: number; bv: string };
  geometry: { coordinates: [number, number] };
}

/** 加上大氣減光後仍亮於 7 等；大氣厚度是簡化的算法，和 city-scene.ts 差不到 0.1 等，因此留一點餘裕 */
function isShown({ properties, geometry }: Star): boolean {
  const [ra, dec] = geometry.coordinates;
  const height =
    Math.sin(dec * RADIANS) * Math.sin(ZENITH[1] * RADIANS) +
    Math.cos(dec * RADIANS) * Math.cos(ZENITH[1] * RADIANS) * Math.cos((ra - ZENITH[0]) * RADIANS);
  if (properties.mag <= 6 || height <= 0) return false;
  return properties.mag + 0.2 * (1 / height - 1) <= 7.15;
}

const { features } = JSON.parse(readFileSync(process.argv[2], "utf8")) as { features: Star[] };
const stars = features.filter(isShown).sort((a, b) => a.properties.mag - b.properties.mag);
const view = new DataView(new ArrayBuffer(stars.length * STAR_BYTES));
const clampByte = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
for (const [index, { properties, geometry }] of stars.entries()) {
  const [ra, dec] = geometry.coordinates;
  const offset = index * STAR_BYTES;
  view.setUint16(offset, Math.round((((ra + 360) % 360) / 360) * 65535), true);
  view.setInt16(offset + 2, Math.round((dec / 90) * 32767), true);
  view.setUint8(offset + 4, clampByte((properties.mag - FAINT_OFFSET + 2) * 30));
  // 沒有色指數的星當作與太陽相近的顏色
  view.setUint8(offset + 5, clampByte((Number(properties.bv || 0.6) + 0.4) * 100));
}
const output = new URL(
  "../src/routes/($lang).stargazing._index/live-city-sky/faint-stars.bin",
  import.meta.url,
);
writeFileSync(fileURLToPath(output), Buffer.from(view.buffer));
console.log(stars.length, "顆");
