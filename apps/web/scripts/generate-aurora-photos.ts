// 重新產生極光頁的靜態圖 public/aurora/*.webp：直接擷取即時畫面，兩者看起來才會一樣
// 需要 ffmpeg（含 libwebp），並先啟動開發伺服器（pnpm run dev:web），網址可用第一個參數指定：
// node apps/web/scripts/generate-aurora-photos.ts http://localhost:5173
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

const origin = process.argv[2] ?? "http://localhost:5173";
const SIZE = { width: 1600, height: 900 };
// 極光在頭頂附近、在天邊、遠到看不到
const PHOTOS = [
  { id: "overhead", place: "yellowknife", kp: "4" },
  { id: "near", place: "banff", kp: "3" },
  { id: "beyond", place: "hobart", kp: "1" },
];
// 手機只看得到中間，圖也小一點，文字才不會因為下載圖片而比較晚出現
const SIZES = [
  { suffix: "", filter: "null" },
  { suffix: "-small", filter: "crop=900:900,scale=640:640" },
];
// 畫面撐滿視窗；正前方偏右，左邊留給文字
const STYLE = `
[data-bleed] figure > div:nth-child(1) { position: fixed !important; inset: 0 !important; width: 100vw !important;
  translate: none !important; mask: none !important; z-index: 9998; background: #000 }
[data-bleed] figure > div:nth-child(3) { position: fixed !important; top: 60px; left: 41%; width: 50%; height: 520px;
  opacity: 0 }
[data-bleed] figure > figcaption { position: fixed !important; top: 0; left: 0; opacity: 0 }`;

const output = fileURLToPath(new URL("../public/aurora/", import.meta.url));
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
for (const { id, place, kp } of PHOTOS) {
  const page = await browser.newPage({ viewport: SIZE });
  await page.addInitScript(() => localStorage.setItem("effects", "on"));
  await page.goto(`${origin}/aurora?place=${place}`);
  await page.locator("figure canvas").waitFor();
  await page.getByRole("slider", { name: "Kp" }).fill(kp);
  await page.addStyleTag({ content: STYLE });
  await page.waitForTimeout(12_000);
  const image = await page.screenshot();
  for (const { suffix, filter } of SIZES) {
    const file = `${output}${id}${suffix}.webp`;
    const options = ["-vf", filter, "-quality", "42", "-compression_level", "6"];
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", "-", ...options, file], { input: image });
    console.log(`${id}${suffix}.webp　${Math.round(statSync(file).size / 1024)} KB`);
  }
  await page.close();
}
await browser.close();
