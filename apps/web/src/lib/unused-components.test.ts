import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const ROOT = fileURLToPath(new URL("../../../..", import.meta.url));
const COMPONENTS = "packages/ui/src/components";
const styles = readFileSync(join(ROOT, "packages/ui/src/styles/globals.css"), "utf8");
const unused = /components\/\{([^}]+)\}\.tsx/.exec(styles)![1].split(",");

// 排除的元件沒有樣式；頁面或其他元件開始使用時，要從 globals.css 的清單拿掉
test("components_without_styles_are_not_used", () => {
  const files = [
    ...globSync("apps/*/src/**/*.{ts,tsx}", { cwd: ROOT }),
    ...globSync(`${COMPONENTS}/*.tsx`, { cwd: ROOT }).filter(
      (file) => !unused.some((name) => file.endsWith(`/${name}.tsx`)),
    ),
  ];
  const used = files.flatMap((file) =>
    [...readFileSync(join(ROOT, file), "utf8").matchAll(/ui\/components\/([a-z-]+)"/g)].map(
      ([, name]) => name,
    ),
  );
  expect(used).toContain("button");
  expect(unused.filter((name) => used.includes(name))).toEqual([]);
});
