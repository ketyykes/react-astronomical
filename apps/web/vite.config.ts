import { fileURLToPath } from "node:url";

import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  // 同時啟動多個開發伺服器時（例如 e2e）各用一份，否則會互相覆蓋；未設定時使用預設位置
  cacheDir: process.env.VITE_CACHE_DIR,
  resolve: {
    tsconfigPaths: true,
  },
  optimizeDeps: {
    entries: ["src/**/*.{ts,tsx}"],
  },
  plugins: [tailwindcss(), reactRouter()],
  environments: {
    client: {
      build: {
        rollupOptions: {
          output: {
            // 路由檔名 `($lang)` 會產生含括號的檔案，Cloudflare 會把瀏覽器的請求不斷重新導向到自己而載不到
            sanitizeFileName: (name) => name.replace(/[^\w.-]/g, "_"),
          },
        },
      },
    },
    ssr: {
      // 區分不同部署的頁面快取，見 workers/page-cache.ts
      define: { BUILD_ID: JSON.stringify(Date.now().toString(36)) },
      build: {
        rollupOptions: {
          // Worker entry wrapping the React Router request handler; must be absolute
          input: fileURLToPath(new URL("./workers/app.ts", import.meta.url)),
        },
      },
    },
  },
});
