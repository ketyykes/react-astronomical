// 重新產生月球與火星的貼圖 public/globe/<天體>.webp（球體）與 <天體>-map.webp（平面地圖）
// 需要 ImageMagick 的 convert（含 WebP 支援）與網路，原始影像約 50 MB，只放在暫存資料夾：
// node apps/web/scripts/generate-globe-textures.ts
// 兩張原圖都是等距圓柱投影，經度 0 度在中央、東經在右；換來源時要用第谷坑與奧林帕斯山等地點重新確認
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 300 * 1024;

const SOURCES = {
  // NASA 科學視覺化工作室，由 LRO 廣角相機的影像製成：https://svs.gsfc.nasa.gov/4720
  moon: "https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_poles_4k.tif",
  // 美國地質調查局，由維京號軌道衛星的影像拼成：
  // https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m
  mars: "https://astrogeology.usgs.gov/ckan/dataset/7131d503-cdc9-45a5-8f83-5126c0fd397e/resource/5ea881c6-01b3-41fa-a7af-42d2131b54f1/download/mars_viking_mdim21_clrmosaic_1km.jpg",
};

const outputDir = fileURLToPath(new URL("../public/globe/", import.meta.url));
mkdirSync(outputDir, { recursive: true });
const workDir = mkdtempSync(join(tmpdir(), "globe-"));

for (const [body, url] of Object.entries(SOURCES)) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} 回傳 ${response.status}`);
  const source = join(workDir, body);
  writeFileSync(source, Buffer.from(await response.arrayBuffer()));

  for (const [name, size] of [
    [`${body}.webp`, "2048x1024!"],
    [`${body}-map.webp`, "1024x512!"],
  ]) {
    const output = join(outputDir, name);
    // 線性濾鏡不會加強銳利度，檔案較小，火星的坑緣也比較自然
    execFileSync("convert", [source, "-filter", "Triangle", "-resize", size, "-strip", output]);
    const { size: bytes } = statSync(output);
    if (bytes > MAX_BYTES) throw new Error(`${name} 超過大小上限`);
    console.log(`${name}　${Math.round(bytes / 1024)} KB`);
  }
}
rmSync(workDir, { recursive: true });
