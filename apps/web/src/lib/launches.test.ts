import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { getLaunchesUrl } from "@/lib/launches";
import { createLaunchLoader } from "@/lib/launches.server";

const START = new Date("2026-12-27T00:00:00Z");

function minutesLater(minutes: number) {
  return new Date(START.getTime() + minutes * 60_000);
}

// 只保留來源回應中會用到的欄位
function createRecord(id: string) {
  return {
    id,
    status: { id: 1, abbrev: "Go" },
    net: "2026-12-28T09:44:25Z",
    net_precision: { id: 0, abbrev: "SEC" },
    launch_service_provider: { name: "Avio S.p.A" },
    rocket: { configuration: { name: "Vega-C" } },
    mission: { name: "IRIDE 1", description: "Earth observation.", orbit: { abbrev: "LEO" } },
    pad: { location: { name: "Guiana Space Centre, French Guiana" } },
  };
}

function createResponse(...results: unknown[]) {
  return Response.json({ results });
}

describe("發射資料", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    // 失敗時會記錄原因，測試中不輸出
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("launches_are_fetched_once_within_ttl", async () => {
    fetchMock.mockImplementation(async () => createResponse(createRecord("a")));
    const getLaunchData = createLaunchLoader();

    const first = await getLaunchData(START);
    await getLaunchData(minutesLater(15));
    await getLaunchData(minutesLater(29));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first).toEqual({
      launches: [
        {
          id: "a",
          rocket: "Vega-C",
          mission: "IRIDE 1",
          missionDescription: "Earth observation.",
          orbit: "LEO",
          provider: "Avio S.p.A",
          location: "Guiana Space Centre, French Guiana",
          net: new Date("2026-12-28T09:44:25Z"),
          precision: "SEC",
          status: "Go",
        },
      ],
      updatedAt: START,
    });

    // 過期後同時進來的請求也只更新一次，其餘先用舊資料
    const [refreshed, concurrent] = await Promise.all([
      getLaunchData(minutesLater(31)),
      getLaunchData(minutesLater(31)),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(refreshed?.updatedAt).toEqual(minutesLater(31));
    expect(concurrent?.updatedAt).toEqual(START);
  });

  test("one_request_covers_recent_launches", async () => {
    // 同一天的網址相同，邊緣快取才有效
    expect(getLaunchesUrl(new Date("2026-12-30T00:00:00Z"))).toBe(
      getLaunchesUrl(new Date("2026-12-30T23:59:59Z")),
    );
    fetchMock.mockImplementation(async () => createResponse(createRecord("a")));
    await createLaunchLoader()(new Date("2026-12-30T05:00:00Z"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL(String(fetchMock.mock.calls[0][0]));
    expect(url.searchParams.get("net__gte")).toBe("2026-12-27");
    expect(url.searchParams.get("ordering")).toBe("net");
  });

  test("updated_at_includes_edge_cache_age", async () => {
    // 邊緣快取的回應已存放 20 分鐘
    fetchMock.mockImplementation(async () =>
      Response.json({ results: [createRecord("a")] }, { headers: { Age: "1200" } }),
    );
    const getLaunchData = createLaunchLoader();

    expect((await getLaunchData(START))?.updatedAt).toEqual(minutesLater(-20));

    // 記憶體快取仍從載入時起算
    expect((await getLaunchData(minutesLater(29)))?.updatedAt).toEqual(minutesLater(-20));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    expect((await getLaunchData(minutesLater(30)))?.updatedAt).toEqual(minutesLater(10));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("stale_launches_are_used_when_source_fails", async () => {
    fetchMock.mockResolvedValueOnce(createResponse(createRecord("a")));
    const getLaunchData = createLaunchLoader();
    const original = await getLaunchData(START);

    fetchMock.mockResolvedValueOnce(new Response("Too Many Requests", { status: 429 }));
    expect(await getLaunchData(minutesLater(31))).toEqual(original);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // 冷卻期間不再請求
    expect(await getLaunchData(minutesLater(35))).toEqual(original);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mockRejectedValueOnce(new DOMException("Timed out", "TimeoutError"));
    expect(await getLaunchData(minutesLater(36))).toEqual(original);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    fetchMock.mockResolvedValueOnce(createResponse(createRecord("b")));
    const recovered = await getLaunchData(minutesLater(41));
    expect(recovered?.launches[0]?.id).toBe("b");
    expect(recovered?.updatedAt).toEqual(minutesLater(41));
  });

  test("launches_are_null_without_any_data", async () => {
    fetchMock.mockImplementation(async () => new Response("Too Many Requests", { status: 429 }));
    const getLaunchData = createLaunchLoader();

    expect(await getLaunchData(START)).toBeNull();
    expect(await getLaunchData(minutesLater(4))).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    expect(await getLaunchData(minutesLater(5))).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("invalid_launch_records_are_skipped", async () => {
    const { net: _net, ...invalidRecord } = createRecord("b");
    fetchMock.mockResolvedValueOnce(
      createResponse(createRecord("a"), invalidRecord, { ...createRecord("c"), mission: null }),
    );
    const data = await createLaunchLoader()(START);

    expect(data?.launches.map(({ id }) => id)).toEqual(["a", "c"]);
    expect(data?.launches[1]).toMatchObject({
      mission: null,
      missionDescription: null,
      orbit: null,
    });

    // 全部不合格時視為來源失效
    fetchMock.mockResolvedValueOnce(createResponse(invalidRecord));
    expect(await createLaunchLoader()(START)).toBeNull();
  });
});
