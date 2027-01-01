// 重新產生月球邊緣的高度圖 src/assets/moon/limb.webp，供日食畫面計算貝里珠與鑽石環
// 需要 ImageMagick 的 convert、ffmpeg（含 libwebp）與網路，原始影像約 33 MB，只放在暫存資料夾：
// node apps/web/scripts/generate-moon-limb.ts
// 來源是 NASA 科學視覺化工作室的 CGI Moon Kit：https://svs.gsfc.nasa.gov/4720
// 高度由 LRO 雷射高度計測得（16 位元，單位 0.5 公尺，0 是半徑 1737.4 公里以下 10 公里）
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { runnerImport } from "vite";

const { module } = await runnerImport<
  typeof import("@/routes/($lang).eclipses.$slug/live-eclipse/limb")
>(
  fileURLToPath(
    new URL("../src/routes/($lang).eclipses.$slug/live-eclipse/limb.ts", import.meta.url),
  ),
);
const { LIMB_COLUMNS, LIMB_DEPTH, LIMB_HEIGHT_STEP, LIMB_LOWEST, LIMB_ROWS } = module;

const SOURCE =
  "https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/ldem_16_uint.tif";
const MAP = { width: 5760, height: 2880, pixelsPerDegree: 16 };
const DEGREES = 180 / Math.PI;

const output = fileURLToPath(new URL("../src/assets/moon/limb.webp", import.meta.url));
const workDir = mkdtempSync(join(tmpdir(), "moon-limb-"));

const response = await fetch(SOURCE);
if (!response.ok) throw new Error(`高度圖回傳 ${response.status}`);
const source = join(workDir, "height.tif");
writeFileSync(source, Buffer.from(await response.arrayBuffer()));
const raw = execFileSync("convert", [source, "-depth", "16", "gray:-"], { maxBuffer: 1 << 28 });
const heights = new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2);

/** 某一點相對平均半徑的高度（公里） */
function getHeight(longitude: number, latitude: number): number {
  const column = Math.floor((longitude + 180) * MAP.pixelsPerDegree) % MAP.width;
  const row = Math.min(MAP.height - 1, Math.floor((90 - latitude) * MAP.pixelsPerDegree));
  return heights[row * MAP.width + column] / 2000 - 10;
}

const pixels = Buffer.alloc(LIMB_COLUMNS * LIMB_ROWS);
let lowest = Infinity;
let highest = -Infinity;
for (let row = 0; row < LIMB_ROWS; row++) {
  // 往正面為正
  const depth = (((row + 0.5) / LIMB_ROWS) * 2 - 1) * (LIMB_DEPTH / DEGREES);
  for (let column = 0; column < LIMB_COLUMNS; column++) {
    // 由北往東量
    const angle = (column / LIMB_COLUMNS) * 2 * Math.PI;
    const east = Math.sin(angle) * Math.cos(depth);
    const north = Math.cos(angle) * Math.cos(depth);
    const height = getHeight(
      Math.atan2(east, Math.sin(depth)) * DEGREES,
      Math.asin(north) * DEGREES,
    );
    lowest = Math.min(lowest, height);
    highest = Math.max(highest, height);
    pixels[row * LIMB_COLUMNS + column] = Math.min(
      255,
      Math.max(0, Math.round((height - LIMB_LOWEST) / LIMB_HEIGHT_STEP)),
    );
  }
}
const png = join(workDir, "limb.png");
const size = `${LIMB_COLUMNS}x${LIMB_ROWS}`;
execFileSync("convert", ["-size", size, "-depth", "8", "gray:-", png], { input: pixels });
// 高度不能失真，用無損壓縮
const options = ["-c:v", "libwebp", "-lossless", "1", "-compression_level", "6"];
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", png, ...options, output]);
rmSync(workDir, { recursive: true });
console.log(
  `高度 ${lowest.toFixed(1)} 至 ${highest.toFixed(1)} 公里　${Math.round(statSync(output).size / 1024)} KB`,
);
