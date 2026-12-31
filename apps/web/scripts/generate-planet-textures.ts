// 重新產生太陽系立體畫面的貼圖 src/assets/planets/<天體>.webp；火星沿用 public/globe/mars-map.webp
// 需要 ImageMagick 的 convert（含 WebP 支援）與網路：node apps/web/scripts/generate-planet-textures.ts
// 來源：Solar System Scope（https://www.solarsystemscope.com/textures/，CC BY 4.0），
// 依 NASA 的影像與高度資料製作；等距圓柱投影，經度 0 度在中央
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "https://www.solarsystemscope.com/textures/download/2k_";

// 花紋少的天體用較小的圖就夠
const TEXTURES: Record<string, { file: string; size: string; options?: string[] }> = {
  sun: { file: "sun.jpg", size: "512x256!" },
  mercury: { file: "mercury.jpg", size: "1024x512!" },
  venus: { file: "venus_atmosphere.jpg", size: "512x256!" },
  earth: { file: "earth_daymap.jpg", size: "1024x512!" },
  jupiter: { file: "jupiter.jpg", size: "1024x512!" },
  saturn: { file: "saturn.jpg", size: "512x256!" },
  uranus: { file: "uranus.jpg", size: "256x128!" },
  // 原圖是深藍色；重新處理航海家 2 號影像的研究指出海王星只比天王星略藍，因此調淡：
  // https://doi.org/10.1093/mnras/stad3761
  neptune: {
    file: "neptune.jpg",
    size: "512x256!",
    options: ["-modulate", "100,38", "-fill", "rgb(150,200,214)", "-colorize", "52"],
  },
  // 由內到外的一條線，不透明度是環的濃淡
  "saturn-ring": { file: "saturn_ring_alpha.png", size: "1024x1!" },
};

const outputDir = fileURLToPath(new URL("../src/assets/planets/", import.meta.url));
mkdirSync(outputDir, { recursive: true });
const workDir = mkdtempSync(join(tmpdir(), "planets-"));

for (const [name, { file, size, options = [] }] of Object.entries(TEXTURES)) {
  const response = await fetch(SOURCE + file);
  if (!response.ok) throw new Error(`${file} 回傳 ${response.status}`);
  const source = join(workDir, file);
  writeFileSync(source, Buffer.from(await response.arrayBuffer()));
  const output = join(outputDir, `${name}.webp`);
  execFileSync("convert", [
    source,
    "-filter",
    "Triangle",
    "-resize",
    size,
    ...options,
    "-strip",
    output,
  ]);
  console.log(`${name}　${Math.round(statSync(output).size / 1024)} KB`);
}
rmSync(workDir, { recursive: true });
