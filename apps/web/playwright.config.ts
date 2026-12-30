import { defineConfig, devices } from "@playwright/test";

import {
  ASTEROID_SOURCE_URL,
  AURORA_SOURCE_URLS,
  ISS_SOURCE_URL,
  SOURCE_PORT,
  TIANGONG_SOURCE_URL,
  LAUNCH_SOURCE_URL,
  NO_SOURCES_WEB_PORT,
  NO_SOURCES_WEB_URL,
  UNAVAILABLE_SOURCE_URL,
  WEATHER_SOURCE_URL,
  WEB_PORT,
  WEB_URL,
} from "./e2e/fixtures/servers";

const reuseExistingServer = !process.env.CI;

function createWebServer(
  port: number,
  url: string,
  launchApiUrl: string,
  issTleUrl: string,
  tiangongTleUrl: string,
  auroraUrls: typeof AURORA_SOURCE_URLS,
  asteroidUrl: string,
  weatherUrl: string,
  cacheName: string,
) {
  return {
    command: `react-router dev --port ${port} --strictPort`,
    url,
    env: {
      VITE_SERVER_URL: "http://localhost:3000",
      LAUNCH_API_URL: launchApiUrl,
      ISS_TLE_URL: issTleUrl,
      TIANGONG_TLE_URL: tiangongTleUrl,
      ...auroraUrls,
      ASTEROID_API_URL: asteroidUrl,
      WEATHER_API_URL: weatherUrl,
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
  // 開發伺服器第一次開啟某一頁時才編譯，預設的 5 秒在機器忙碌時不夠
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: WEB_URL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // 只啟動前端；後端 API 由各測試以 page.route 模擬，伺服器端擷取的發射資料、太空站軌道、極光、小行星與天氣來自假來源
  webServer: [
    {
      command: "node e2e/fixtures/source-server.ts",
      url: LAUNCH_SOURCE_URL,
      env: { PORT: String(SOURCE_PORT) },
      reuseExistingServer,
    },
    createWebServer(
      WEB_PORT,
      WEB_URL,
      LAUNCH_SOURCE_URL,
      ISS_SOURCE_URL,
      TIANGONG_SOURCE_URL,
      AURORA_SOURCE_URLS,
      ASTEROID_SOURCE_URL,
      WEATHER_SOURCE_URL,
      "e2e",
    ),
    createWebServer(
      NO_SOURCES_WEB_PORT,
      NO_SOURCES_WEB_URL,
      UNAVAILABLE_SOURCE_URL,
      UNAVAILABLE_SOURCE_URL,
      UNAVAILABLE_SOURCE_URL,
      {
        AURORA_KP_URL: UNAVAILABLE_SOURCE_URL,
        AURORA_MAP_URL: UNAVAILABLE_SOURCE_URL,
        AURORA_OUTLOOK_URL: UNAVAILABLE_SOURCE_URL,
        AURORA_NOWCAST_URL: UNAVAILABLE_SOURCE_URL,
        AURORA_ALERTS_URL: UNAVAILABLE_SOURCE_URL,
      },
      UNAVAILABLE_SOURCE_URL,
      UNAVAILABLE_SOURCE_URL,
      "e2e-no-sources",
    ),
  ],
});
