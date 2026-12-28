import { fileURLToPath } from "node:url";

import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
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
      build: {
        rollupOptions: {
          // Worker entry wrapping the React Router request handler; must be absolute
          input: fileURLToPath(new URL("./workers/app.ts", import.meta.url)),
        },
      },
    },
  },
});
