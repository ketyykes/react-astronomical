import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import z from "zod";

import { aurora } from "@/lib/agent/resources/aurora.server";
import { loader } from "@/routes/api.v1.$";
import { action as mcpAction } from "@/routes/mcp";

import {
  createAlerts,
  createAuroraMap,
  createKpForecast,
  createNowcast,
  createOutlook,
} from "../../../e2e/fixtures/aurora-sources";

const NOW = new Date("2026-12-28T05:32:00Z");
const ORIGIN = "https://example.com";

const fetchMock = vi.fn<(url: string) => Promise<Response>>();

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  vi.stubGlobal("fetch", fetchMock);
  // 失敗時會記錄原因，測試中不輸出
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function load(search = "") {
  const request = new Request(`${ORIGIN}/api/v1/aurora${search}`);
  return loader({ request, params: { "*": "aurora" } });
}

async function callTool(input: Record<string, unknown>) {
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
        params: { name: "get_aurora_forecast", arguments: input },
      }),
    }),
  });
  return response.text();
}

// 來源資料會快取在模組內，因此依「全部失敗 → 部分失敗」的順序寫在同一個測試，各階段隔開冷卻時間
test("aurora_night_date_is_explained", () => {
  // 夏末可能午夜後才天黑，日期不是天黑的那一天
  const properties = JSON.stringify(z.toJSONSchema(aurora.output));
  expect(properties).toContain("darkStart may fall after midnight, on the following date");
});

test("aurora_api_matches_the_page", async () => {
  fetchMock.mockImplementation(async () => new Response("Unavailable", { status: 503 }));
  const unavailable = await load();
  expect(unavailable.status).toBe(503);
  expect(Number(unavailable.headers.get("Retry-After"))).toBeGreaterThan(0);
  const { error } = await unavailable.json();
  expect(error.code).toBe("source_unavailable");
  expect(error.message).toContain("https://services.swpc.noaa.gov/");
  expect(await callTool({})).toContain('"isError":true');

  // 只有機率模型失敗
  vi.setSystemTime(NOW.getTime() + 6 * 60_000);
  fetchMock.mockImplementation(async (url) => {
    if (url.includes("k-index")) return Response.json(createKpForecast(NOW));
    if (url.includes("27-day")) return new Response(createOutlook(NOW));
    return new Response("Unavailable", { status: 503 });
  });
  const partial = await load("?place=tromso&lang=en");
  expect(partial.status).toBe(200);
  const { data: partialData } = await partial.json();
  expect(partialData.probability).toBeNull();
  expect(partialData.geomagnetic).not.toBeNull();
  expect(partialData.outlook).not.toBeNull();

  vi.setSystemTime(NOW.getTime() + 12 * 60_000);
  fetchMock.mockImplementation(async (url) => {
    if (url.includes("k_index_1m")) return Response.json(createNowcast(new Date()));
    if (url.includes("alerts")) return Response.json(createAlerts(NOW));
    if (url.includes("api.met.no")) return new Response("Unavailable", { status: 503 });
    return Response.json(createAuroraMap(NOW));
  });
  const response = await load("?place=tromso&lang=en");
  const { data, meta } = await response.json();

  expect(meta.url).toBe(`${ORIGIN}/en/aurora?place=tromso`);
  expect(meta.sources[0]).toEqual({
    name: expect.stringContaining("NOAA"),
    url: expect.stringMatching(/^https:/),
  });
  expect(data.place).toEqual({
    id: "tromso",
    name: "Tromsø",
    latitude: 69.65,
    longitude: 18.96,
    geomagneticLatitude: 67.3,
    neededKp: { low: 0, fair: 0, good: 3 },
    timeZone: "Europe/Oslo",
  });
  expect(data.activity).toEqual({
    now: { time: "2026-12-28T06:44:00+01:00", kp: 1.33, stormScale: null },
    recentPeak: { time: "2026-12-28T04:44:00+01:00", kp: 4, stormScale: null },
    warnings: [
      {
        kp: 4,
        stormScale: null,
        from: "2026-12-28T03:32:00+01:00",
        until: "2026-12-28T12:32:00+01:00",
      },
    ],
  });

  // 時刻都是特羅姆瑟的當地時間（UTC+1）
  expect(JSON.stringify(data)).not.toMatch(/T\d\d:\d\d[\d:.]*(Z|\+08:00)"/);
  expect(data.geomagnetic.current).toEqual({
    start: "2026-12-28T04:00:00+01:00",
    end: "2026-12-28T07:00:00+01:00",
    kp: 1.33,
    stormScale: null,
    status: "estimated",
  });
  expect(data.geomagnetic.peak).toMatchObject({
    start: "2026-12-29T16:00:00+01:00",
    kp: 6.67,
    stormScale: "G3",
    status: "predicted",
  });
  // 只列目前與之後的時段
  expect(data.geomagnetic.periods).toHaveLength(24);
  expect(data.geomagnetic.periods[0]).toEqual(data.geomagnetic.current);
  expect(data.probability).toEqual({
    observedAt: "2026-12-28T06:22:00+01:00",
    forecastFor: "2026-12-28T07:22:00+01:00",
    overheadPercent: expect.any(Number),
    polewardPercent: expect.any(Number),
  });
  expect(data.probability.polewardPercent).toBeGreaterThan(0);

  expect(data.nights).toHaveLength(3);
  // 06:44 還沒天亮，第一晚是前一天開始的
  expect(data.nights[0]).toEqual({
    date: "2026-12-27",
    darkness: "night",
    darkStart: expect.stringMatching(/^2026-12-27T1[56]:.*\+01:00$/),
    darkEnd: expect.stringMatching(/^2026-12-28T0[678]:.*\+01:00$/),
    // 即時推估比還有效的 Kp 4 預警可靠；取不到雲量時最多是有機會
    kp: { max: 1.33, stormScale: null, isPartial: false, source: "forecast" },
    chance: "fair",
    best: {
      start: "2026-12-28T06:44:00+01:00",
      end: data.nights[0].darkEnd,
      kp: 1.33,
      stormScale: null,
      source: "forecast",
      cloudPercent: null,
    },
    clouds: null,
    moon: { illuminationFraction: expect.any(Number), aboveHorizon: expect.any(String) },
  });
  expect(data.planning).toMatchObject({
    season: { start: "09-03", end: "04-08" },
    bestMonths: [1, 2, 10, 11, 12],
  });
  for (const values of [
    data.planning.nightCloudPercent,
    data.planning.darkHours,
    data.planning.stormDaysPercent,
  ]) {
    expect(values).toHaveLength(12);
  }
  expect(data.outlook.days).toHaveLength(20);
  expect(data.outlook.days[0]).toEqual({ date: "2026-12-28", maxKp: 2 });

  // 省略地點時使用黃刀鎮；不接受 city，避免誤以為回傳的是該城市的資料
  const fallback = await (await load()).json();
  expect(fallback.data.place).toMatchObject({ id: "yellowknife", name: "黃刀鎮" });
  expect(fallback.meta.url).toBe(`${ORIGIN}/aurora`);
  for (const search of ["?place=taipei", "?city=taipei"]) {
    const invalid = await load(search);
    expect(invalid.status, search).toBe(400);
    expect((await invalid.json()).error.message, search).toMatch(/place|yellowknife/);
  }

  const tool = await callTool({ place: "tromso", lang: "en" });
  expect(tool).toContain(`Cite this page: ${ORIGIN}/en/aurora?place=tromso`);
  expect(tool).toContain("2026-12-29T16:00:00+01:00");
});
