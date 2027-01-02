// 重新產生星座列表頁「把星座畫出來」的星座圖與位置：
//   src/assets/constellations/*.webp 與 src/routes/($lang).constellations._index/live-atlas/figures.json
// 需要 ffmpeg（含 libwebp）與網路：node apps/web/scripts/generate-constellation-figures.ts，再以 vp check --fix 整理格式
// 圖取自 Stellarium 的 modern 星空文化（Free Art License，授權見 src/assets/constellations/LICENSE），只縮小與轉檔，顏色在繪製時才加上
// 每張圖附有三顆恆星在圖上的位置；恆星的座標取自 d3-celestial（BSD-3-Clause，授權見 src/lib/astronomy/star-data.LICENSE）
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ART = "https://raw.githubusercontent.com/Stellarium/stellarium/master/skycultures/modern";
const STARS = "https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/stars.8.json";
const DEGREE = Math.PI / 180;

interface Art {
  constellations: {
    id: string;
    image?: { file: string; size: [number, number]; anchors: { pos: number[]; hip: number }[] };
  }[];
}

interface Stars {
  features: { id: number; geometry: { coordinates: [number, number] } }[];
}

async function download(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} 回傳 ${response.status}`);
  return response;
}

const source = fileURLToPath(
  new URL("../src/lib/astronomy/constellation-data.json", import.meta.url),
);
const { constellations } = JSON.parse(readFileSync(source, "utf8")) as {
  constellations: { id: string; center: [number, number]; radius: number; lines: string[] }[];
};
const art = (await (await download(`${ART}/index.json`)).json()) as Art;
const stars = new Map(
  ((await (await download(STARS)).json()) as Stars).features.map(({ id, geometry }) => [
    id,
    geometry.coordinates,
  ]),
);

/** 恆星方向的單位向量 */
function getStar(hip: number): number[] {
  const place = stars.get(hip);
  if (!place) throw new Error(`找不到 HIP ${hip}`);
  const [a, d] = place.map((value) => value * DEGREE);
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}

/** 三乘三矩陣的反矩陣，依列排列 */
function invert([a, b, c, d, e, f, g, h, i]: number[]): number[] {
  const size = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return [
    e * i - f * h,
    c * h - b * i,
    b * f - c * e,
    f * g - d * i,
    a * i - c * g,
    c * d - a * f,
    d * h - e * g,
    b * g - a * h,
    a * e - b * d,
  ].map((value) => value / size);
}

const output = fileURLToPath(new URL("../src/assets/constellations/", import.meta.url));
const workDir = mkdtempSync(join(tmpdir(), "constellation-art-"));
let total = 0;
const figures = [];
for (const { id, center, radius, lines } of constellations) {
  const image = art.constellations.find((item) => item.id.toLowerCase().endsWith(` ${id}`))?.image;
  if (image) {
    const file = join(workDir, `${id}.png`);
    writeFileSync(file, Buffer.from(await (await download(`${ART}/${image.file}`)).arrayBuffer()));
    const encode = ["-c:v", "libwebp", "-quality", "75", "-compression_level", "6"];
    execFileSync("ffmpeg", [
      ...["-y", "-loglevel", "error", "-i", file, "-pix_fmt", "yuv420p"],
      ...encode,
      `${output}${id}.webp`,
    ]);
    total += statSync(`${output}${id}.webp`).size;
  }
  figures.push({ id, center, radius, lines, art: image ? getPlane(image) : null });
}
rmSync(workDir, { recursive: true });

/** 圖是天球前的一塊平面，經過三顆恆星：圖上 (u, v)（0 到 1，由左上角起算）的方向是 矩陣 × (u, v, 1)，矩陣依欄排列 */
function getPlane({ size, anchors }: NonNullable<Art["constellations"][number]["image"]>) {
  const spots = anchors.map(({ pos }) => [pos[0] / size[0], pos[1] / size[1], 1]);
  const directions = anchors.map(({ hip }) => getStar(hip));
  // 依欄排列的三個位置
  const inverse = invert([0, 1, 2].flatMap((row) => spots.map((spot) => spot[row])));
  return [0, 1, 2].flatMap((column) =>
    [0, 1, 2].map((axis) => {
      const value = directions.reduce(
        (sum, direction, index) => sum + direction[axis] * inverse[index * 3 + column],
        0,
      );
      return Number(value.toFixed(5));
    }),
  );
}

const json = fileURLToPath(
  new URL("../src/routes/($lang).constellations._index/live-atlas/figures.json", import.meta.url),
);
writeFileSync(json, JSON.stringify(figures));
console.log(`${figures.length} 座，圖共 ${Math.round(total / 1024)} KB`);
