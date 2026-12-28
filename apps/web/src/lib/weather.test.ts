import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { getStargazing } from "@/lib/astronomy/stargazing.server";
import { CITIES, resolveCity } from "@/lib/cities";
import {
  createForecastLoader,
  getCloudCover,
  QUICK_WAIT_MS,
  waitBriefly,
} from "@/lib/weather.server";

const HOUR = 3_600_000;
// 台北 12/28 傍晚 5 點
const START = new Date("2026-12-28T09:00:00Z");
const taipei = resolveCity("taipei");
const tokyo = resolveCity("tokyo");

function hoursLater(hours: number) {
  return new Date(START.getTime() + hours * HOUR);
}

// 只保留來源回應中會用到的欄位；逐時資料才有 next_1_hours
function createEntry(time: Date, total: number, isHourly = true) {
  return {
    time: time.toISOString().replace(".000Z", "Z"),
    data: {
      instant: {
        details: { cloud_area_fraction: total },
      },
      ...(isHourly && { next_1_hours: { summary: { symbol_code: "fair_night" } } }),
      next_6_hours: { summary: { symbol_code: "fair_night" } },
    },
  };
}

// 從 from 起 60 筆逐時資料，之後改為每 6 小時一筆
function createForecast(from: Date, total: number) {
  const at = (hours: number) => new Date(from.getTime() + hours * HOUR);
  return {
    properties: {
      meta: { updated_at: from.toISOString() },
      timeseries: [
        ...Array.from({ length: 60 }, (_, index) => createEntry(at(index), total)),
        ...[60, 66, 72].map((hours) => createEntry(at(hours), total, false)),
      ],
    },
  };
}

function createResponse(body: unknown, expires?: Date) {
  return Response.json(body, { headers: expires ? { Expires: expires.toUTCString() } : {} });
}

describe("天氣預報", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    // 失敗時會記錄原因，測試中不輸出
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  test("forecast_is_cached_per_city", async () => {
    vi.stubEnv("WEATHER_API_URL", "http://localhost:1/weather");
    // 期限短於條款要求的 3 小時，以 3 小時為準
    fetchMock.mockImplementation(async () =>
      createResponse(createForecast(START, 10), hoursLater(0.5)),
    );
    const getForecast = createForecastLoader();

    const first = await getForecast(taipei, START);
    await getForecast(taipei, hoursLater(2.9));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first?.updatedAt).toEqual(START);

    await getForecast(tokyo, START);
    await getForecast(tokyo, hoursLater(2.9));
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:1/weather?lat=25.03&lon=121.56",
      "http://localhost:1/weather?lat=35.68&lon=139.69",
    ]);

    // 期限較晚時依來源的 Expires
    fetchMock.mockImplementation(async () =>
      createResponse(createForecast(START, 10), hoursLater(8)),
    );
    await getForecast(taipei, hoursLater(3));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await getForecast(taipei, hoursLater(7.9));
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await getForecast(taipei, hoursLater(8));
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  test("stale_forecast_expires", async () => {
    fetchMock.mockResolvedValueOnce(createResponse(createForecast(START, 10)));
    const getForecast = createForecastLoader();
    const original = await getForecast(taipei, START);

    // 來源錯誤、格式不符或沒有任何逐時資料時，沿用舊資料
    const failures = [
      new Response("Forbidden", { status: 403 }),
      createResponse({ properties: {} }),
      createResponse({
        properties: {
          meta: { updated_at: START.toISOString() },
          timeseries: [createEntry(START, 10, false)],
        },
      }),
    ];
    for (const [index, failure] of failures.entries()) {
      fetchMock.mockResolvedValueOnce(failure);
      const now = hoursLater(4 + index);
      const forecast = await getForecast(taipei, now);
      expect(fetchMock).toHaveBeenCalledTimes(2 + index);
      expect(forecast).toEqual(original);
      const stargazing = getStargazing(now, taipei, forecast);
      expect(stargazing.nights[0].rating).toBe("good");
      expect(stargazing.updatedAt).toEqual(START);
    }

    // 三天後舊資料不再涵蓋今晚，視為沒有天氣資料
    fetchMock.mockRejectedValue(new DOMException("Timed out", "TimeoutError"));
    const later = hoursLater(72);
    const stargazing = getStargazing(later, taipei, await getForecast(taipei, later));
    expect(stargazing.nights.map(({ rating }) => rating)).toEqual([
      "unknown",
      "unknown",
      "unknown",
    ]);
    expect(stargazing.updatedAt).toBeNull();

    expect(await createForecastLoader()(taipei, START)).toBeNull();
  });

  test("cloud_cover_is_limited_to_hourly_range", async () => {
    const body = createForecast(START, 40);
    // 不合格的項目視為沒有該小時的資料
    body.properties.timeseries[2] = createEntry(hoursLater(2), Number.NaN);
    fetchMock.mockResolvedValueOnce(createResponse(body));
    const forecast = await createForecastLoader()(taipei, START);

    expect(getCloudCover(forecast, hoursLater(1.9))).toBe(40);
    expect(getCloudCover(forecast, hoursLater(2.5))).toBeNull();
    expect(getCloudCover(forecast, hoursLater(59.9))).toBe(40);
    // 每 6 小時一筆的資料不算
    expect(getCloudCover(forecast, hoursLater(60))).toBeNull();
    expect(getCloudCover(forecast, hoursLater(-0.1))).toBeNull();
    expect(getCloudCover(null, START)).toBeNull();
  });

  test("requests_identify_the_site", async () => {
    // 條款要求標示應用程式與聯絡方式
    fetchMock.mockImplementation(async () => createResponse(createForecast(START, 10)));
    await createForecastLoader()(taipei, START);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      "https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=25.03&lon=121.56",
    );
    expect(new Headers(init?.headers).get("User-Agent")).toBe(
      "Skywell/1.0 (+https://github.com/ketyykes/react-astronomical)",
    );
  });

  test("deprecated_version_is_logged", async () => {
    // 來源以 203 表示這個版本即將停用，資料仍可使用
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockImplementation(async () =>
      Response.json(createForecast(START, 10), { status: 203 }),
    );
    expect(await createForecastLoader()(taipei, START)).not.toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("deprecated"));
  });

  test("secondary_pages_wait_briefly", async () => {
    vi.useFakeTimers();
    try {
      // Workers 啟動時會先渲染首頁，那時呼叫 clearTimeout 會拋出錯誤，整頁都無法預先編譯
      const clear = vi.spyOn(globalThis, "clearTimeout");
      expect(await waitBriefly(Promise.resolve("forecast"))).toBe("forecast");
      expect(clear).not.toHaveBeenCalled();

      const slow = waitBriefly(new Promise(() => {}));
      await vi.advanceTimersByTimeAsync(QUICK_WAIT_MS);
      expect(await slow).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test("coordinates_have_at_most_four_decimals", () => {
    for (const { latitude, longitude } of CITIES) {
      // 來源會以 403 拒絕五位以上的小數
      expect(`${latitude},${longitude}`).toMatch(/^-?\d+(\.\d{1,4})?,-?\d+(\.\d{1,4})?$/);
    }
  });
});
