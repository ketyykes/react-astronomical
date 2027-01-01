// 重新產生火星頁的靜態圖 public/mars.webp：水手號峽谷那一面，和即時畫面一開始的鏡頭相同
// 需要 ImageMagick 的 convert（含 WebP 支援）與 ffmpeg（含 libwebp），影像取自 public/globe/mars.webp：
// node apps/web/scripts/generate-mars-photo.ts
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { runnerImport } from "vite";

const { module } = await runnerImport<typeof import("@/routes/($lang).mars/live-mars/camera")>(
  fileURLToPath(new URL("../src/routes/($lang).mars/live-mars/camera.ts", import.meta.url)),
  { resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } } },
);
const { getCamera, getFocalLength, PHOTO_POSE } = module;

const SIZE = 720;
const SOURCE = { width: 2048, height: 1024 };
const source = fileURLToPath(new URL("../public/globe/mars.webp", import.meta.url));
const output = fileURLToPath(new URL("../public/mars.webp", import.meta.url));
const map = execFileSync("convert", [source, "-depth", "8", "rgb:-"], { maxBuffer: 1 << 26 });

/** 貼圖上兩點之間內插的顏色（線性的亮度） */
function getColor(u: number, v: number, channel: number): number {
  const x = u * SOURCE.width - 0.5;
  const y = Math.min(SOURCE.height - 1.001, Math.max(0, v * SOURCE.height - 0.5));
  const [left, top] = [Math.floor(x), Math.floor(y)];
  let sum = 0;
  for (const [column, row, weight] of [
    [left, top, (1 - x + left) * (1 - y + top)],
    [left + 1, top, (x - left) * (1 - y + top)],
    [left, top + 1, (1 - x + left) * (y - top)],
    [left + 1, top + 1, (x - left) * (y - top)],
  ]) {
    const at = (row * SOURCE.width + ((column + SOURCE.width) % SOURCE.width)) * 3 + channel;
    sum += (map[at] / 255) ** 2.2 * weight;
  }
  return sum;
}

const { position, right, up, forward } = getCamera(PHOTO_POSE);
const focal = getFocalLength(SIZE / 2);
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const pixels = Buffer.alloc(SIZE * SIZE * 4);

for (let row = 0; row < SIZE; row++) {
  for (let column = 0; column < SIZE; column++) {
    const [x, y] = [(column + 0.5 - SIZE / 2) / focal, (SIZE / 2 - row - 0.5) / focal];
    const ray = forward.map((value, axis) => value + x * right[axis] + y * up[axis]);
    const length = Math.hypot(...ray);
    const direction = ray.map((value) => value / length);
    const along = -dot(position, direction);
    const closest = Math.sqrt(Math.max(0, dot(position, position) - along * along));
    const coverage = Math.min(1, Math.max(0, ((1 - closest) * focal) / along + 0.5));
    if (coverage === 0) continue;

    const distance = along - Math.sqrt(Math.max(0, 1 - closest * closest));
    const point = position.map((value, axis) => value + direction[axis] * distance);
    const u = Math.atan2(point[1], point[0]) / (2 * Math.PI) + 0.5;
    const v = 0.5 - Math.asin(Math.min(1, Math.max(-1, point[2]))) / Math.PI;
    // 太陽在鏡頭後方，明暗與即時畫面的著色器相近
    const facing = Math.max(0.03, -dot(point, direction));
    const light = facing * 0.55 + 0.45;
    const at = (row * SIZE + column) * 4;
    const color = [0, 1, 2].map((channel) => getColor(u, v, channel));
    const gray = dot(color, [0.3, 0.6, 0.1]);
    for (let channel = 0; channel < 3; channel++) {
      const albedo = Math.max(0, gray + (color[channel] - gray) * 1.35) * [1.1, 0.9, 0.72][channel];
      const value = 1 - Math.exp(-albedo * [1, 0.95, 0.88][channel] * light * 2.1 * 1.45);
      pixels[at + channel] = Math.round(value ** (1 / 2.2) * 255);
    }
    pixels[at + 3] = Math.round(coverage * 255);
  }
}

const input = [
  "-f",
  "rawvideo",
  "-pixel_format",
  "rgba",
  "-video_size",
  `${SIZE}x${SIZE}`,
  "-i",
  "-",
];
// 手機上是最大的一張圖，壓小一點才不會拖慢頁面
const options = ["-quality", "45", "-compression_level", "6"];
execFileSync("ffmpeg", ["-v", "error", "-y", ...input, ...options, output], { input: pixels });
console.log(`mars.webp　${Math.round(statSync(output).size / 1024)} KB`);
