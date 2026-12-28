import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

const LOADED = new Date("2026-12-28T08:00:00Z");
const MINUTE = 60_000;

/** 模擬瀏覽器：裝置時鐘快了 skew，頁面在伺服器時刻 servedAt 送達 */
async function load({ skew = 0, servedAt }: { skew?: number; servedAt?: Date }) {
  vi.resetModules();
  const received = (servedAt ?? LOADED).getTime() + skew;
  vi.setSystemTime(received);
  vi.stubGlobal("performance", {
    now: () => 0,
    timeOrigin: received - 300,
    getEntriesByType: () => [
      {
        responseStart: 300,
        serverTiming: servedAt
          ? [
              { name: "cfExtPri", duration: 0 },
              { name: "server-now", duration: servedAt.getTime() },
            ]
          : [],
      },
    ],
  });
  return import("./server-clock");
}

describe("伺服器時刻", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("elapsed_time_includes_age_of_cached_page", async () => {
    // 頁面在 9 分鐘前產生，由快取送出；裝置時鐘快或慢 3 小時都一樣
    for (const skew of [0, 180 * MINUTE, -180 * MINUTE]) {
      const servedAt = new Date(LOADED.getTime() + 9 * MINUTE);
      const { createElapsedTimer } = await load({ skew, servedAt });
      const getElapsed = createElapsedTimer(LOADED);
      expect(getElapsed()).toBe(9 * MINUTE);
      vi.advanceTimersByTime(5000);
      expect(getElapsed()).toBe(9 * MINUTE + 5000);

      // 之後換頁取得的資料不論新舊，都以同一個時差計算
      expect(createElapsedTimer(new Date(servedAt.getTime() + 5000))()).toBe(0);
      expect(createElapsedTimer(new Date(servedAt.getTime() - MINUTE))()).toBe(MINUTE + 5000);
    }
  });

  test("elapsed_time_starts_at_zero_without_server_time", async () => {
    const { createElapsedTimer } = await load({ skew: 60 * MINUTE });
    const getElapsed = createElapsedTimer(LOADED);
    expect(getElapsed()).toBe(0);
    vi.advanceTimersByTime(3000);
    expect(getElapsed()).toBe(3000);
  });

  test("elapsed_time_is_never_negative", async () => {
    // 伺服器先記下時刻，之後才執行 loader
    const { createElapsedTimer } = await load({ servedAt: LOADED });
    expect(createElapsedTimer(new Date(LOADED.getTime() + 200))()).toBe(0);
  });
});
