import { defineConfig, devices } from "@playwright/test";

// 使用獨立的 port，避免與 `pnpm dev` 的 5173 衝突
const WEB_URL = "http://localhost:5174";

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
    command: "react-router dev --port 5174 --strictPort",
    url: WEB_URL,
    env: { VITE_SERVER_URL: "http://localhost:3000" },
    reuseExistingServer: !process.env.CI,
  },
});
