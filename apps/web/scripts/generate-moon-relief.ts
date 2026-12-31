// 重新產生月相頁即時月亮的貼圖 src/assets/moon/surface.webp（顏色）與 relief.webp（東西向坡度）
// 需要 ImageMagick 的 convert、ffmpeg（含 libwebp）與網路，原始影像約 60 MB，只放在暫存資料夾：
// node apps/web/scripts/generate-moon-relief.ts
// 來源是 NASA 科學視覺化工作室的 CGI Moon Kit：https://svs.gsfc.nasa.gov/4720
// 顏色由 LRO 廣角相機的影像製成，高度由 LRO 雷射高度計測得（16 位元，單位 0.5 公尺）
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = "https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/";
// 天平動最多 8 度，只需要經度正負 100 度的範圍
const HALF_SPAN = 100;
const WIDTH = 1440;
const HEIGHT = 1296;
const COLOR_SIZE = { width: 1200, height: 1080 };
const HEIGHT_MAP = { width: 5760, height: 2880, pixelsPerDegree: 16 };
const MOON_RADIUS = 1_737_400;
// 坡度乘上這個倍數後存成亮度，128 是平地；與著色器的 SLOPE_SCALE 相同
const SLOPE_SCALE = 260;

const outputDir = fileURLToPath(new URL("../src/assets/moon/", import.meta.url));
mkdirSync(outputDir, { recursive: true });
const workDir = mkdtempSync(join(tmpdir(), "moon-"));

async function download(name: string): Promise<string> {
  const response = await fetch(BASE + name);
  if (!response.ok) throw new Error(`${name} 回傳 ${response.status}`);
  const path = join(workDir, name);
  writeFileSync(path, Buffer.from(await response.arrayBuffer()));
  return path;
}

/** 將 PNG 存成 WebP；quality 是 0 到 100 */
function encode(input: string, name: string, quality: number) {
  const output = join(outputDir, name);
  const options = ["-c:v", "libwebp", "-quality", String(quality), "-compression_level", "6"];
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", input, ...options, output]);
  console.log(`${name}　${Math.round(statSync(join(outputDir, name)).size / 1024)} KB`);
}

const color = await download("lroc_color_poles_4k.tif");
const span = (4096 * 2 * HALF_SPAN) / 360;
execFileSync("convert", [
  color,
  "-resize",
  "4096x2048!",
  "-gravity",
  "center",
  "-crop",
  `${Math.round(span)}x2048+0+0`,
  "+repage",
  "-filter",
  "Lanczos",
  "-resize",
  `${COLOR_SIZE.width}x${COLOR_SIZE.height}!`,
  "-strip",
  join(workDir, "surface.png"),
]);
encode(join(workDir, "surface.png"), "surface.webp", 50);

const raw = execFileSync(
  "convert",
  [await download("ldem_16_uint.tif"), "-depth", "16", "gray:-"],
  {
    maxBuffer: 1 << 28,
  },
);
const heights = new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2);
const slopes = Buffer.alloc(WIDTH * HEIGHT);
const { width, height, pixelsPerDegree } = HEIGHT_MAP;

/** 高度圖上某一點的高度（公尺），雙線性內插 */
function getHeight(longitude: number, latitude: number): number {
  const x = (longitude + 180) * pixelsPerDegree - 0.5;
  const y = Math.min(height - 1.001, Math.max(0, (90 - latitude) * pixelsPerDegree - 0.5));
  const [column, row] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - column, y - row];
  const at = (dx: number, dy: number) =>
    heights[(row + dy) * width + ((column + dx + width) % width)];
  const top = at(0, 0) * (1 - u) + at(1, 0) * u;
  const bottom = at(0, 1) * (1 - u) + at(1, 1) * u;
  return (top * (1 - v) + bottom * v) / 2;
}

for (let row = 0; row < HEIGHT; row++) {
  const latitude = 90 - ((row + 0.5) * 180) / HEIGHT;
  // 固定以相同的地面距離計算坡度，靠近兩極才不會放大雜訊
  const step = Math.min(0.09 / Math.cos((latitude * Math.PI) / 180), 5);
  const ground = (2 * step * Math.PI * MOON_RADIUS * Math.cos((latitude * Math.PI) / 180)) / 180;
  for (let column = 0; column < WIDTH; column++) {
    const longitude = -HALF_SPAN + ((column + 0.5) * 2 * HALF_SPAN) / WIDTH;
    const rise = getHeight(longitude + step, latitude) - getHeight(longitude - step, latitude);
    slopes[row * WIDTH + column] = Math.min(
      255,
      Math.max(0, Math.round(128 + (rise / ground) * SLOPE_SCALE)),
    );
  }
}
const relief = join(workDir, "relief.png");
execFileSync("convert", ["-size", `${WIDTH}x${HEIGHT}`, "-depth", "8", "gray:-", relief], {
  input: slopes,
});
encode(relief, "relief.webp", 35);
rmSync(workDir, { recursive: true });
