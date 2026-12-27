import { fileURLToPath } from "node:url";

import { defineConfig } from "vite-plus";

export default defineConfig({
  resolve: {
    // 讓根目錄的 `vp test` 也能解析前端的 `@/`
    alias: { "@": fileURLToPath(new URL("./apps/web/src", import.meta.url)) },
  },
  lint: {
    ignorePatterns: [
      "node_modules/**",
      "**/node_modules/**",
      "apps/web/build/**",
      "apps/web/.react-router/**",
      "apps/server/dist/**",
      "packages/db/dist/**",
      ".alchemy/**",
      ".wrangler/**",
      "**/.wrangler/**",
    ],
    options: {
      typeAware: false,
      typeCheck: false,
    },
  },
  fmt: {
    ignorePatterns: [
      "node_modules/**",
      "**/node_modules/**",
      "apps/web/build/**",
      "apps/web/.react-router/**",
      "apps/server/dist/**",
      "packages/db/dist/**",
      ".alchemy/**",
      ".wrangler/**",
      "**/.wrangler/**",
      // OpenSpec 產生的 skill 與 schema，更新時會被覆寫
      ".agents/skills/openspec*/**",
      "openspec/schemas/**",
    ],
    singleQuote: false,
    semi: true,
    sortPackageJson: true,
    // 分組順序：外部套件 → @/ → 相對路徑
    sortImports: true,
  },
  staged: {
    "*.{js,ts,jsx,tsx,vue,svelte,json,jsonc,css,md}": "vp check --fix",
  },
});
