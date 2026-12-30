import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { loader } from "@/routes/api.v1.$";
import { action as mcpAction } from "@/routes/mcp";

const ORIGIN = "https://example.com";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-29T06:40:00Z"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

function load(search = "") {
  const request = new Request(`${ORIGIN}/api/v1/sun${search}`);
  return loader({ request, params: { "*": "sun" } });
}

async function loadData(search = "") {
  const response = await load(search);
  expect(response.status, search).toBe(200);
  return response.json();
}

test("sun_api_returns_times", async () => {
  const { data, meta } = await loadData("?city=taipei&date=2027-01-01");
  expect(data).toEqual({
    city: expect.objectContaining({ id: "taipei", timeZone: "Asia/Taipei" }),
    date: "2027-01-01",
    sunrise: "2027-01-01T06:39:00+08:00",
    sunriseAzimuthDegrees: 115,
    solarNoon: "2027-01-01T11:57:00+08:00",
    solarNoonAltitudeDegrees: 42,
    solarNoonShadowRatio: 1.11,
    shortestNoonShadowDates: ["2027-06-21"],
    sunset: "2027-01-01T17:15:00+08:00",
    sunsetAzimuthDegrees: 245,
    daylightMinutes: 637,
    changeFromPreviousDaySeconds: expect.any(Number),
    twilight: {
      astronomicalDawn: "2027-01-01T05:17:00+08:00",
      nauticalDawn: "2027-01-01T05:45:00+08:00",
      civilDawn: "2027-01-01T06:14:00+08:00",
      civilDusk: "2027-01-01T17:40:00+08:00",
      nauticalDusk: "2027-01-01T18:09:00+08:00",
      astronomicalDusk: "2027-01-01T18:37:00+08:00",
    },
    goldenHour: {
      morning: { start: "2027-01-01T06:23:00+08:00", end: "2027-01-01T07:13:00+08:00" },
      evening: { start: "2027-01-01T16:42:00+08:00", end: "2027-01-01T17:31:00+08:00" },
    },
    blueHour: {
      morning: { start: "2027-01-01T06:14:00+08:00", end: "2027-01-01T06:23:00+08:00" },
      evening: { start: "2027-01-01T17:31:00+08:00", end: "2027-01-01T17:40:00+08:00" },
    },
    solarTerm: {
      current: { id: "winterSolstice", name: "冬至", time: "2026-12-22T04:50:00+08:00" },
      next: { id: "minorCold", name: "小寒", time: "2027-01-05T22:10:00+08:00" },
    },
  });
  expect(data.changeFromPreviousDaySeconds).toBeGreaterThan(15);
  expect(data.changeFromPreviousDaySeconds).toBeLessThan(25);
  expect(meta.url).toBe(`${ORIGIN}/sun?date=2027-01-01`);

  // 預設是該城市的今天；整夜不會全黑時沒有天文曙暮光
  expect((await loadData("?city=los-angeles")).data.date).toBe("2026-12-28");
  const { data: london } = await loadData("?city=london&date=2027-06-21&lang=en");
  expect(london.twilight).toMatchObject({ astronomicalDawn: null, astronomicalDusk: null });
  expect(london.city.name).toBe("London");

  const response = await mcpAction({
    request: new Request(`${ORIGIN}/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "get_sun_times", arguments: { city: "tokyo", date: "2027-07-04" } },
      }),
    }),
  });
  expect(await response.text()).toContain("sun?city=tokyo&date=2027-07-04");
});

test("sun_api_rejects_invalid_date", async () => {
  for (const date of ["2027-02-30", "1899-12-31", "2101-01-01", "today"]) {
    const response = await load(`?date=${date}`);
    expect(response.status, date).toBe(400);
    expect(JSON.stringify(await response.json()), date).toContain("1900-01-01");
  }
});
