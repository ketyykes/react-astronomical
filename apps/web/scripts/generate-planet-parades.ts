// 重新產生 2026 年 12 月到 2035 年各城市同時看得到四顆以上肉眼行星的期間 src/lib/astronomy/planet-parades.json。
// 標準和行星頁相同，逐晚計算在請求時太慢，因此預先算好；城市清單或看得到的標準改變後要重新產生
// 用法：node apps/web/scripts/generate-planet-parades.ts，再以 vp check --fix 整理格式；約需幾分鐘
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { runnerImport } from "vite";

import type { CityParades } from "../src/lib/astronomy/planet-parades.server";

const { module } = await runnerImport<typeof import("./find-planet-parades")>(
  fileURLToPath(new URL("find-planet-parades.ts", import.meta.url)),
  { resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } } },
);

const data: Record<string, CityParades> = module.findPlanetParades();
writeFileSync(
  new URL("../src/lib/astronomy/planet-parades.json", import.meta.url),
  `${JSON.stringify(data, null, 2)}\n`,
);
console.log(
  Object.entries(data)
    .map(([id, { parades, complete }]) => `${id} ${parades.length}+${complete.length}`)
    .join("、"),
);
