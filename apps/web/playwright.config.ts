import { defineConfig, devices } from "@playwright/test";

import {
  ISS_SOURCE_URL,
  LAUNCH_SOURCE_PORT,
  LAUNCH_SOURCE_URL,
  NO_LAUNCHES_WEB_PORT,
  NO_LAUNCHES_WEB_URL,
  UNAVAILABLE_SOURCE_URL,
  WEB_PORT,
  WEB_URL,
} from "./e2e/fixtures/servers";

const reuseExistingServer = !process.env.CI;

function createWebServer(
  port: number,
  url: string,
  launchApiUrl: string,
  issTleUrl: string,
  cacheName: string,
) {
  return {
    command: `react-router dev --port ${port} --strictPort`,
    url,
    env: {
      VITE_SERVER_URL: "http://localhost:3000",
      LAUNCH_API_URL: launchApiUrl,
      ISS_TLE_URL: issTleUrl,
      VITE_CACHE_DIR: `node_modules/.vite/${cacheName}`,
    },
    reuseExistingServer,
  };
}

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
  // 只啟動前端；後端 API 由各測試以 page.route 模擬，伺服器端擷取的發射資料與太空站軌道來自假來源
  webServer: [
    {
      command: "node e2e/fixtures/launch-server.ts",
      url: LAUNCH_SOURCE_URL,
      env: { PORT: String(LAUNCH_SOURCE_PORT) },
      reuseExistingServer,
    },
    createWebServer(WEB_PORT, WEB_URL, LAUNCH_SOURCE_URL, ISS_SOURCE_URL, "e2e"),
    createWebServer(
      NO_LAUNCHES_WEB_PORT,
      NO_LAUNCHES_WEB_URL,
      UNAVAILABLE_SOURCE_URL,
      UNAVAILABLE_SOURCE_URL,
      "e2e-no-sources",
    ),
  ],
});
