import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { WARM_UP_ORIGIN } from "@/lib/warm-up-origin";
import { QUICK_WAIT_MS } from "@/lib/weather.server";

import { createWeather } from "../../../e2e/fixtures/weather-source";
import { loader } from "./route";

const NOW = new Date("2026-12-28T12:00:00Z");
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

function load(url: string) {
  return loader({ url: new URL(url), params: {} } as Parameters<typeof loader>[0]);
}

test("warm_up_does_not_request_weather", async () => {
  // 啟動階段不能連外，請求一定失敗，還會留下錯誤紀錄
  expect((await load(WARM_UP_ORIGIN)).outlook).toMatchObject({ verdict: null, window: null });
  expect(fetchMock).not.toHaveBeenCalled();
});

test("slow_weather_still_shows_old_clouds", async () => {
  fetchMock.mockResolvedValueOnce(Response.json(createWeather(NOW)));
  const first = await load("https://example.com/");
  expect(first.outlook.window?.cloud).toBeLessThan(30);

  // 三個多小時後快取過期，來源卻卡住
  vi.setSystemTime(NOW.getTime() + 3.5 * 3_600_000);
  fetchMock.mockImplementation(() => new Promise(() => {}));
  const slow = load("https://example.com/");
  await vi.advanceTimersByTimeAsync(QUICK_WAIT_MS);
  expect((await slow).outlook.window?.cloud).toBeLessThan(30);
});
