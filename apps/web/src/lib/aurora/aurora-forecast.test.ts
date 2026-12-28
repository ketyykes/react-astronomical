import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { createAuroraForecastLoader } from "@/lib/aurora/aurora-forecast.server";
import { resolveAuroraPlace } from "@/lib/aurora/places";

import {
  createAuroraMap,
  createKpForecast,
  createOutlook,
} from "../../../e2e/fixtures/aurora-sources";

const START = new Date("2026-12-28T05:32:00Z");
const TROMSO = resolveAuroraPlace("tromso");

type SourceName = "kp" | "map" | "outlook";

function minutesLater(minutes: number) {
  return new Date(START.getTime() + minutes * 60_000);
}

function getSourceName(url: string): SourceName {
  if (url.endsWith("/noaa-planetary-k-index-forecast.json")) return "kp";
  if (url.endsWith("/ovation_aurora_latest.json")) return "map";
  if (url.endsWith("/27-day-outlook.txt")) return "outlook";
  throw new Error(`Unexpected source: ${url}`);
}

const responses: Record<SourceName, () => Response> = {
  kp: () => Response.json(createKpForecast(START), { headers: { Age: "60" } }),
  map: () => Response.json(createAuroraMap(START)),
  outlook: () => new Response(createOutlook(START)),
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
  const counts = { kp: 0, map: 0, outlook: 0 };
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
  // 展望只列今天以後的日期
  expect(complete.outlook?.days[0].date).toBe("2026-12-28");
  expect(complete.outlook?.days).toHaveLength(20);
  expect(complete.nights).toHaveLength(3);
  expect(complete.nights[0]).toMatchObject({ kp: { isPartial: false } });

  const failures: [string, () => Response][] = [
    ["狀態 503", () => new Response("Service Unavailable", { status: 503 })],
    ["錯誤頁", () => new Response("<html>Error</html>")],
    ["格式不符", () => Response.json({ message: "error" })],
  ];
  for (const name of ["kp", "map", "outlook"] as const) {
    for (const [reason, respond] of failures) {
      mockSources({ [name]: respond });
      const forecast = await createAuroraForecastLoader()(START, TROMSO);
      const label = `${name} ${reason}`;
      expect(forecast[name], label).toBeNull();
      for (const other of ["kp", "map", "outlook"] as const) {
        if (other !== name) {
          expect(forecast[other], label).toEqual(complete[other]);
        }
      }
      // 夜晚的時段由本站計算，只有 Kp 會缺少
      expect(
        forecast.nights.map(({ date }) => date),
        label,
      ).toEqual(complete.nights.map(({ date }) => date));
      if (name === "kp") {
        expect(forecast.nights[0], label).toMatchObject({ kp: null });
      }
    }
  }
});

test("aurora_sources_are_cached_separately", async () => {
  mockSources();
  const load = createAuroraForecastLoader();
  await load(START, TROMSO);
  await load(minutesLater(9), resolveAuroraPlace("hobart"));
  expect(countRequests()).toEqual({ kp: 1, map: 1, outlook: 1 });
  await load(minutesLater(10), TROMSO);
  expect(countRequests()).toEqual({ kp: 2, map: 2, outlook: 1 });
  await load(minutesLater(6 * 60), TROMSO);
  expect(countRequests()).toEqual({ kp: 3, map: 3, outlook: 2 });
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
