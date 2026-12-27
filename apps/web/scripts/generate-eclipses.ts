// 重新產生 2026–2050 年的日月食資料 src/lib/astronomy/eclipse-data.json
// 修改 eclipse-catalog-builder.ts 或城市清單後，在儲存庫任一位置執行：node apps/web/scripts/generate-eclipses.ts
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { runnerImport } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));

// Node.js 不認得 `@/` 別名，改由 Vite 依 tsconfig 解析
const { module } = await runnerImport<
  typeof import("../src/lib/astronomy/eclipse-catalog-builder")
>("./src/lib/astronomy/eclipse-catalog-builder.ts", { root, resolve: { tsconfigPaths: true } });

const eclipses = module.buildEclipses(2026, 2050);
writeFileSync(
  new URL("../src/lib/astronomy/eclipse-data.json", import.meta.url),
  `${JSON.stringify(eclipses, null, 2)}\n`,
);
console.log(`已寫入 ${eclipses.length} 次日月食`);
