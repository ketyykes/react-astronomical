// 重新產生火星的地形 src/assets/mars/：整顆的地形圖，以及各地靠近看時的影像與地形圖
// 需要 ffmpeg（含 libwebp）與網路，只讀取需要的列，共約 2 GB，視網路約 5 到 20 分鐘：
// node apps/web/scripts/generate-mars-terrain.ts
// 影像由維京號軌道衛星拍攝：https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m
// 高度由火星全球探勘者號的雷射高度計（MOLA）測量：https://astrogeology.usgs.gov/search/map/mars_mgs_mola_dem_463m
// 兩張原圖都沒有壓縮、一列一列排好（彩色的紅、綠、藍是分開的三張），等距圓柱投影，經度 0 度在中央
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { runnerImport } from "vite";

const { module } = await runnerImport<typeof import("@/routes/($lang).mars/live-mars/terrain")>(
  fileURLToPath(new URL("../src/routes/($lang).mars/live-mars/terrain.ts", import.meta.url)),
);
const { DETAILS, HIGHEST_KM, LOWEST_KM, RADIUS_KM, SLOPE_SCALE, WHOLE } = module;

const BASE = "https://asc-pds-services.s3.us-west-2.amazonaws.com/mosaic/";
const SOURCES = {
  color: { url: `${BASE}Mars_Viking_MDIM21_ClrMosaic_global_232m.tif`, width: 92_160, samples: 3 },
  height: { url: `${BASE}Mars_MGS_MOLA_DEM_mosaic_global_463m.tif`, width: 46_080, samples: 1 },
};
// 整顆的影像已有細節，地形只供明暗
const WHOLE_SIZE: [number, number] = [1024, 512];
// 每個輸出的列最多平均這麼多列原圖，平均分布在範圍內
const MAX_ROWS = 8;
const CONCURRENCY = 24;
const RADIANS = Math.PI / 180;

const outputDir = fileURLToPath(new URL("../src/assets/mars/", import.meta.url));
mkdirSync(outputDir, { recursive: true });
const workDir = mkdtempSync(join(tmpdir(), "mars-"));

async function readRange(url: string, start: number, length: number): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { Range: `bytes=${start}-${start + length - 1}` },
      });
      if (response.status !== 206) throw new Error(`${url} 回傳 ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 4) throw error;
    }
  }
}

/** TIFF 第一列影像的位置（標籤 273），並確認沒有壓縮（標籤 259） */
async function findFirstRow(url: string): Promise<number> {
  const header = await readRange(url, 0, 16);
  if (header.toString("latin1", 0, 2) !== "II") throw new Error(`${url} 不是預期的格式`);
  const isBig = header.readUInt16LE(2) === 43;
  const directory = isBig ? Number(header.readBigUInt64LE(8)) : header.readUInt32LE(4);
  const entrySize = isBig ? 20 : 12;
  const block = await readRange(url, directory, 4096);
  const count = isBig ? Number(block.readBigUInt64LE(0)) : block.readUInt16LE(0);
  const tags = new Map<number, number>();
  for (let index = 0; index < count; index++) {
    const at = (isBig ? 8 : 2) + index * entrySize;
    tags.set(
      block.readUInt16LE(at),
      isBig ? Number(block.readBigUInt64LE(at + 12)) : block.readUInt32LE(at + 8),
    );
  }
  if ((tags.get(259)! & 0xffff) !== 1) throw new Error(`${url} 有壓縮，不能直接讀取`);
  const list = await readRange(url, tags.get(273)!, 8);
  return isBig ? Number(list.readBigUInt64LE(0)) : list.readUInt32LE(0);
}

/** 讀取一塊範圍，縮小成 size；每個點是範圍內的平均 */
async function readArea(
  kind: keyof typeof SOURCES,
  { west, east, north, south }: typeof WHOLE,
  [width, height]: [number, number],
): Promise<Float32Array> {
  const { url, width: sourceWidth, samples } = SOURCES[kind];
  const firstRow = await findFirstRow(url);
  const bytes = kind === "color" ? 1 : 2;
  const rowSize = sourceWidth * bytes;
  const perDegree = sourceWidth / 360;
  const firstColumn = Math.round((west + 180) * perDegree);
  const columns = Math.round((east - west) * perDegree);
  const output = new Float32Array(width * height * samples);

  const readRow = async (row: number) => {
    const step = (north - south) / height;
    const from = Math.floor((90 - north + row * step) * perDegree);
    const rows = Math.min(MAX_ROWS, Math.max(1, Math.round(step * perDegree)));
    for (let index = 0; index < rows; index++) {
      const line = from + Math.floor((index * step * perDegree) / rows);
      for (let sample = 0; sample < samples; sample++) {
        const plane = (sample * sourceWidth) / 2;
        const start = firstRow + (plane + line) * rowSize + firstColumn * bytes;
        const data = await readRange(url, start, columns * bytes);
        for (let x = 0; x < width; x++) {
          const [left, right] = [x, x + 1].map((edge) => Math.floor((edge * columns) / width));
          let sum = 0;
          for (let column = left; column < right; column++) {
            sum += bytes === 1 ? data[column] : data.readInt16LE(column * 2);
          }
          output[(row * width + x) * samples + sample] += sum / (right - left) / rows;
        }
      }
    }
  };
  const rows = Array.from({ length: height }, (_, row) => row);
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (let row = rows.pop(); row !== undefined; row = rows.pop()) await readRow(row);
    }),
  );
  return output;
}

function writeImage(name: string, pixels: Uint8Array, size: string, type: string, quality: number) {
  const source = join(workDir, `${name}.raw`);
  writeFileSync(source, pixels);
  const output = join(outputDir, `${name}.webp`);
  const input = ["-f", "rawvideo", "-pixel_format", type, "-video_size", size, "-i", source];
  const options = ["-pix_fmt", "yuv420p", "-quality", String(quality), "-compression_level", "6"];
  execFileSync("ffmpeg", ["-v", "error", "-y", ...input, ...options, output]);
  console.log(`${name}.webp　${Math.round(statSync(output).size / 1024)} KB`);
}

const toByte = (value: number) => Math.round(Math.min(255, Math.max(0, value)));
const encodeSlope = (slope: number) =>
  toByte(128 + Math.sign(slope) * Math.sqrt(Math.abs(slope)) * SLOPE_SCALE);

async function writeRelief(
  name: string,
  bounds: typeof WHOLE,
  [width, height]: [number, number],
  quality: number,
) {
  const meters = await readArea("height", bounds, [width, height]);
  const isRound = bounds.east - bounds.west === 360;
  const getHeight = (column: number, row: number) => {
    const x = isRound ? (column + width) % width : Math.min(width - 1, Math.max(0, column));
    return meters[Math.min(height - 1, Math.max(0, row)) * width + x] / 1000;
  };
  const pixels = new Uint8Array(width * height * 3);
  const stepNorth = ((bounds.north - bounds.south) / height) * RADIANS * RADIUS_KM;

  for (let row = 0; row < height; row++) {
    const latitude = bounds.north - ((row + 0.5) * (bounds.north - bounds.south)) / height;
    const stepEast =
      ((bounds.east - bounds.west) / width) *
      RADIANS *
      RADIUS_KM *
      Math.max(0.02, Math.cos(latitude * RADIANS));
    for (let column = 0; column < width; column++) {
      const at = row * width + column;
      const east = getHeight(column + 1, row) - getHeight(column - 1, row);
      const north = getHeight(column, row - 1) - getHeight(column, row + 1);
      pixels[at] = encodeSlope(east / (2 * stepEast));
      pixels[at + width * height] = encodeSlope(north / (2 * stepNorth));
      pixels[at + 2 * width * height] = toByte(
        ((getHeight(column, row) - LOWEST_KM) / (HIGHEST_KM - LOWEST_KM)) * 255,
      );
    }
  }
  writeImage(name, pixels, `${width}x${height * 3}`, "gray", quality);
}

await writeRelief("relief", WHOLE, WHOLE_SIZE, 60);
for (const [place, { bounds, size }] of Object.entries(DETAILS)) {
  const color = await readArea("color", bounds, size);
  writeImage(place, Uint8Array.from(color, toByte), size.join("x"), "rgb24", 72);
  await writeRelief(`${place}-relief`, bounds, size, 45);
}
rmSync(workDir, { recursive: true });
