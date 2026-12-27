import { defineConfig, devices } from "@playwright/test";

// 使用獨立的 port，避免與 `pnpm dev` 的 5173 衝突；同時執行多份測試時以 E2E_PORT 錯開
const WEB_PORT = process.env.E2E_PORT ?? 5174;
const WEB_URL = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  // 不使用 .spec / .test，避免被 Vitest（vp test）抓到
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB_URL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // 只啟動前端；後端 API 由各測試以 page.route 模擬
  webServer: {
    command: `react-router dev --port ${WEB_PORT} --strictPort`,
    url: WEB_URL,
    env: { VITE_SERVER_URL: "http://localhost:3000" },
    reuseExistingServer: !process.env.CI,
  },
});
