// 由月球貼圖 public/globe/moon.webp 投影出從地球看到的正面 public/moon-near-side.webp，北方朝上、天平動為零
// 需要 ImageMagick 的 convert 與 ffmpeg（含 WebP 支援），不需要網路：
// node apps/web/scripts/generate-moon-near-side.ts
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SIZE = 720;
// 先畫成兩倍大再縮小，邊緣才會平滑
const RENDER_SIZE = SIZE * 2;
const WIDTH = 2048;
const HEIGHT = 1024;

const getPath = (name: string) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));
const texture = execFileSync("convert", [getPath("globe/moon.webp"), "-depth", "8", "gray:-"], {
  maxBuffer: WIDTH * HEIGHT * 2,
});
if (texture.length !== WIDTH * HEIGHT) throw new Error("貼圖的大小不是 2048×1024");

/** 貼圖上某一點的亮度，由四個像素內插 */
function getBrightness(x: number, y: number): number {
  const [left, top] = [Math.floor(x), Math.min(Math.max(Math.floor(y), 0), HEIGHT - 2)];
  const [right, bottom] = [x - left, Math.min(Math.max(y - top, 0), 1)];
  const getPixel = (dx: number, dy: number) =>
    texture[(top + dy) * WIDTH + ((left + dx + WIDTH) % WIDTH)];
  return (
    (getPixel(0, 0) * (1 - right) + getPixel(1, 0) * right) * (1 - bottom) +
    (getPixel(0, 1) * (1 - right) + getPixel(1, 1) * right) * bottom
  );
}

// 灰階與透明度
const pixels = Buffer.alloc(RENDER_SIZE * RENDER_SIZE * 4);
for (let row = 0; row < RENDER_SIZE; row += 1) {
  for (let column = 0; column < RENDER_SIZE; column += 1) {
    const x = ((column + 0.5) / RENDER_SIZE) * 2 - 1;
    const y = 1 - ((row + 0.5) / RENDER_SIZE) * 2;
    const depth = Math.sqrt(Math.max(1 - x * x - y * y, 0));
    const longitude = Math.atan2(x, depth) / Math.PI;
    const latitude = Math.asin(y) / Math.PI;
    const brightness = getBrightness(
      ((longitude + 1) / 2) * WIDTH - 0.5,
      (0.5 - latitude) * HEIGHT - 0.5,
    );
    const offset = (row * RENDER_SIZE + column) * 4;
    pixels.fill(Math.round(brightness), offset, offset + 3);
    pixels[offset + 3] = Math.hypot(x, y) <= 1 ? 255 : 0;
  }
}

const output = getPath("moon-near-side.webp");
const size = `${RENDER_SIZE}x${RENDER_SIZE}`;
const png = execFileSync(
  "convert",
  ["-size", size, "-depth", "8", "rgba:-", "-resize", `${SIZE}x${SIZE}`, "png:-"],
  { input: pixels },
);
const options = ["-c:v", "libwebp", "-quality", "40", "-compression_level", "6"];
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "-", ...options, output], { input: png });
console.log(`moon-near-side.webp　${Math.round(statSync(output).size / 1024)} KB`);
