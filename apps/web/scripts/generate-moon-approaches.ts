// 重新產生 2026 到 2035 年各城市看得到的月亮靠近行星 src/lib/astronomy/moon-approaches.json，格式見 ApproachRecord。
// 同一次靠近連續幾晚都看得到時，只留最近的一晚。逐晚計算在請求時太慢，因此預先算好
// 用法：node apps/web/scripts/generate-moon-approaches.ts，再以 vp check --fix 整理格式；約需幾分鐘
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { runnerImport } from "vite";

import type { ApproachRecord } from "../src/lib/astronomy/moon-neighbors.server";

const { module } = await runnerImport<typeof import("./find-moon-approaches")>(
  fileURLToPath(new URL("find-moon-approaches.ts", import.meta.url)),
  { resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } } },
);

const data: Record<string, ApproachRecord[]> = module.findMoonApproaches();
writeFileSync(
  new URL("../src/lib/astronomy/moon-approaches.json", import.meta.url),
  JSON.stringify(data),
);
console.log(
  Object.entries(data)
    .map(([id, list]) => `${id} ${list.length}`)
    .join("、"),
);
