// 重新產生太空站頁立體地球的貼圖 src/assets/earth/{day,night}.webp
// 需要 ImageMagick 的 convert、ffmpeg（含 libwebp）與網路：node apps/web/scripts/generate-earth-textures.ts
// 來源：Solar System Scope（https://www.solarsystemscope.com/textures/，CC BY 4.0），
// 依 NASA 的 Blue Marble 與 Black Marble 製作；等距圓柱投影，經度 0 度在中央
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "https://www.solarsystemscope.com/textures/download/";
const TEXTURES = {
  day: { file: "8k_earth_daymap.jpg", size: "3072x1536!", quality: "34" },
  // 燈光是很小的點，要清楚一些
  night: { file: "8k_earth_nightmap.jpg", size: "4096x2048!", quality: "30" },
};

const outputDir = fileURLToPath(new URL("../src/assets/earth/", import.meta.url));
mkdirSync(outputDir, { recursive: true });
const workDir = mkdtempSync(join(tmpdir(), "earth-"));

for (const [name, { file, size, quality }] of Object.entries(TEXTURES)) {
  const response = await fetch(SOURCE + file);
  if (!response.ok) throw new Error(`${file} 回傳 ${response.status}`);
  const source = join(workDir, file);
  writeFileSync(source, Buffer.from(await response.arrayBuffer()));
  const resized = join(workDir, `${name}.png`);
  execFileSync("convert", [source, "-filter", "Triangle", "-resize", size, resized]);
  const output = join(outputDir, `${name}.webp`);
  const encoding = ["-c:v", "libwebp", "-quality", quality, "-compression_level", "6"];
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", resized, ...encoding, output]);
  console.log(`${name}　${Math.round(statSync(output).size / 1024)} KB`);
}
rmSync(workDir, { recursive: true });
