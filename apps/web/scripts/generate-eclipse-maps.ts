// 重新產生每一次日食的路徑資料 src/lib/eclipse-map/eclipse-map-data.json
// 先執行 generate-eclipses.ts；修改 eclipse-map-builder.ts 後，在儲存庫任一位置執行：node apps/web/scripts/generate-eclipse-maps.ts
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { runnerImport } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));

// Node.js 不認得 `@/` 別名，改由 Vite 依 tsconfig 解析
const config = { root, resolve: { tsconfigPaths: true } };
const { module: builder } = await runnerImport<
  typeof import("../src/lib/eclipse-map/eclipse-map-builder")
>("./src/lib/eclipse-map/eclipse-map-builder.ts", config);
const { module: catalog } = await runnerImport<
  typeof import("../src/lib/astronomy/eclipses.server")
>("./src/lib/astronomy/eclipses.server.ts", config);

const maps = catalog
  .getEclipses(new Date(0), new Date(Date.UTC(2100, 0, 1)))
  .filter((eclipse) => eclipse.type === "solar")
  .map(builder.buildEclipseMap);
writeFileSync(
  new URL("../src/lib/eclipse-map/eclipse-map-data.json", import.meta.url),
  `${JSON.stringify(maps, null, 2)}\n`,
);
console.log(`已寫入 ${maps.length} 次日食的路徑`);
