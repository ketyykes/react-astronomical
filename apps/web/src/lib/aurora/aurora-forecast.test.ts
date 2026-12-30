import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { createAuroraForecastLoader } from "@/lib/aurora/aurora-forecast.server";
import { resolveAuroraPlace } from "@/lib/aurora/places";

import {
  createAlerts,
  createAuroraMap,
  createKpForecast,
  createNowcast,
  createOutlook,
} from "../../../e2e/fixtures/aurora-sources";

const START = new Date("2026-12-28T05:32:00Z");
const TROMSO = resolveAuroraPlace("tromso");

const SOURCES = ["kp", "map", "outlook", "nowcast", "warnings"] as const;
type SourceName = (typeof SOURCES)[number] | "weather";

function minutesLater(minutes: number) {
  return new Date(START.getTime() + minutes * 60_000);
}

function getSourceName(url: string): SourceName {
  if (url.endsWith("/noaa-planetary-k-index-forecast.json")) return "kp";
  if (url.endsWith("/ovation_aurora_latest.json")) return "map";
  if (url.endsWith("/27-day-outlook.txt")) return "outlook";
  if (url.endsWith("/planetary_k_index_1m.json")) return "nowcast";
  if (url.endsWith("/alerts.json")) return "warnings";
  if (url.startsWith("https://api.met.no/")) return "weather";
  throw new Error(`Unexpected source: ${url}`);
}

const responses: Record<SourceName, () => Response> = {
  kp: () => Response.json(createKpForecast(START), { headers: { Age: "60" } }),
  map: () => Response.json(createAuroraMap(START)),
  outlook: () => new Response(createOutlook(START)),
  nowcast: () => Response.json(createNowcast(START)),
  warnings: () => Response.json(createAlerts(START)),
  weather: () =>
    Response.json({
      properties: {
        meta: { updated_at: "2026-12-28T05:00:00Z" },
        timeseries: Array.from({ length: 60 }, (_, index) => ({
          time: new Date(Date.parse("2026-12-28T05:00:00Z") + index * 3_600_000).toISOString(),
          data: {
            instant: { details: { cloud_area_fraction: 20 } },
            next_1_hours: { summary: { symbol_code: "fair_night" } },
          },
        })),
      },
    }),
};

const fetchMock = vi.fn<(url: string) => Promise<Response>>();

function mockSources(overrides: Partial<typeof responses> = {}) {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url) => {
    const name = getSourceName(url);
    return (overrides[name] ?? responses[name])();
  });
}

function countRequests() {
  const counts = { kp: 0, map: 0, outlook: 0, nowcast: 0, warnings: 0, weather: 0 };
  for (const [url] of fetchMock.mock.calls) {
    counts[getSourceName(url)] += 1;
  }
  return counts;
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  // 失敗時會記錄原因，測試中不輸出
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("aurora_sources_fail_independently", async () => {
  mockSources();
  const complete = await createAuroraForecastLoader()(START, TROMSO);
  expect(complete.kp).toMatchObject({
    updatedAt: minutesLater(-1),
    current: { start: new Date("2026-12-28T03:00:00Z"), kp: 1.33 },
    // 接下來三天的最高值，不含已過去的磁暴
    peak: { start: new Date("2026-12-29T15:00:00Z"), kp: 6.67, stormScale: "G3" },
  });
  expect(complete.kp?.periods).toHaveLength(81);
  expect(complete.map?.places.tromso.poleward).toBeGreaterThan(0);
  // 展望從三天預報之後開始，同一天才不會有兩種 Kp
  expect(complete.outlook?.days[0].date).toBe("2027-01-01");
  expect(complete.outlook?.days).toHaveLength(16);
  expect(complete.nights).toHaveLength(3);
  expect(complete.nowcast).toMatchObject({ kp: 1.33, peak: { kp: 4 } });
  // 只有還沒結束的預警
  expect(complete.warnings).toEqual([
    { kp: 4, stormScale: null, from: minutesLater(-180), until: minutesLater(360) },
  ]);
  expect(complete.weatherUpdatedAt).toEqual(new Date("2026-12-28T05:00:00Z"));
  expect(complete.nights[0]).toMatchObject({
    // 特羅姆瑟天亮前的最後一段大多在下一個 3 小時，Kp 4 的預警還有效
    kp: { max: 4, isPartial: false, source: "warning" },
    chance: "fair",
    best: { isWholeNight: true, cloud: expect.any(Number) },
    cloud: { average: expect.any(Number), isPartial: false },
  });

  const failures: [string, () => Response][] = [
    ["狀態 503", () => new Response("Service Unavailable", { status: 503 })],
    ["錯誤頁", () => new Response("<html>Error</html>")],
    ["格式不符", () => Response.json({ message: "error" })],
  ];
  for (const name of SOURCES) {
    for (const [reason, respond] of failures) {
      mockSources({ [name]: respond });
      const forecast = await createAuroraForecastLoader()(START, TROMSO);
      const label = `${name} ${reason}`;
      expect(forecast[name], label).toBeNull();
      for (const other of SOURCES) {
        // 拿不到三天預報時，展望從今天開始
        if (name === "kp" && other === "outlook") {
          expect(forecast.outlook?.days, label).toHaveLength(20);
        } else if (other !== name) {
          expect(forecast[other], label).toEqual(complete[other]);
        }
      }
      // 夜晚的時段由本站計算，只有 Kp 會缺少
      expect(
        forecast.nights.map(({ date }) => date),
        label,
      ).toEqual(complete.nights.map(({ date }) => date));
      if (name === "kp") {
        // 只剩預警涵蓋的時段知道 Kp
        expect(forecast.nights[0], label).toMatchObject({ kp: { source: "warning" } });
        expect(forecast.nights[1], label).toMatchObject({ kp: null, chance: "unknown" });
      }
    }
  }
});

test("aurora_sources_are_cached_separately", async () => {
  mockSources();
  const load = createAuroraForecastLoader();
  await load(START, TROMSO);
  await load(minutesLater(4), resolveAuroraPlace("hobart"));
  expect(countRequests()).toMatchObject({ kp: 1, map: 1, outlook: 1, nowcast: 1, warnings: 1 });
  // 即時的推估與預警更新得比較勤
  await load(minutesLater(9), TROMSO);
  expect(countRequests()).toMatchObject({ kp: 1, map: 1, outlook: 1, nowcast: 2, warnings: 2 });
  await load(minutesLater(10), TROMSO);
  expect(countRequests()).toMatchObject({ kp: 2, map: 2, outlook: 1, nowcast: 2, warnings: 2 });
  await load(minutesLater(6 * 60), TROMSO);
  expect(countRequests()).toMatchObject({ kp: 3, map: 3, outlook: 2, nowcast: 3, warnings: 3 });
});

test("outdated_aurora_data_is_hidden", async () => {
  mockSources();
  const load = createAuroraForecastLoader();
  const original = await load(START, TROMSO);

  // 來源失效後沿用舊資料，過舊的逐項消失
  const unavailable = () => new Response("Service Unavailable", { status: 503 });
  mockSources({ kp: unavailable, map: unavailable, outlook: unavailable });
  const hour = 60;
  const recent = await load(minutesLater(2 * hour), TROMSO);
  expect(recent.map).toEqual(original.map);
  expect(recent.kp?.periods).toEqual(original.kp?.periods);

  // 機率模型的觀測時間（樣本為 10 分鐘前）超過 3 小時
  expect((await load(minutesLater(2 * hour + 50), TROMSO)).map).not.toBeNull();
  const later = await load(minutesLater(2 * hour + 51), TROMSO);
  expect(later.map).toBeNull();
  expect(later.kp).not.toBeNull();
  // 推估停更半小時就不算現在；預警到有效時間為止
  expect(later.nowcast).toBeNull();
  expect(later.warnings).toHaveLength(1);
  expect((await load(minutesLater(6 * hour + 1), TROMSO)).warnings).toEqual([]);

  // 最後一筆已觀測的時段在 28 日 03 時結束，超過 12 小時就不能當成目前的情形
  expect((await load(new Date("2026-12-28T15:00:00Z"), TROMSO)).kp).not.toBeNull();
  const stale = await load(new Date("2026-12-28T15:01:00Z"), TROMSO);
  expect(stale.kp).toBeNull();
  expect(stale.nights[0]).toMatchObject({ kp: null });

  // 展望在 12 月 21 日發布，每週更新；超過兩週視為過舊
  expect((await load(new Date("2027-01-04T01:03:00Z"), TROMSO)).outlook).not.toBeNull();
  expect((await load(new Date("2027-01-04T01:04:00Z"), TROMSO)).outlook).toBeNull();

  // 剛取得但內容本身就過舊時相同
  mockSources({ map: () => Response.json(createAuroraMap(minutesLater(-4 * hour))) });
  expect((await createAuroraForecastLoader()(START, TROMSO)).map).toBeNull();

  // 來源停更但仍正常回應：預報還涵蓋現在，觀測卻停在兩天前
  mockSources({ kp: () => Response.json(createKpForecast(minutesLater(-48 * hour))) });
  const frozen = await createAuroraForecastLoader()(START, TROMSO);
  expect(frozen.kp).toBeNull();
  expect(frozen.map).not.toBeNull();
  // 沒有任何觀測時無從判斷新舊
  const predictedOnly = createKpForecast(START).filter(({ observed }) => observed === "predicted");
  mockSources({ kp: () => Response.json(predictedOnly) });
  expect((await createAuroraForecastLoader()(START, TROMSO)).kp).toBeNull();
});
