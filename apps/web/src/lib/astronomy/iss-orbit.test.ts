import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { createOrbitLoader } from "@/lib/astronomy/iss-orbit.server";

const START = new Date("2026-12-27T00:00:00Z");
// 2026-12-27 取自 wheretheiss.at 的真實根數
const LINE1 = "1 25544U 98067A   26360.66968306  .00005637  00000+0  10664-3 0  9991";
const LINE2 = "2 25544  51.6322  67.3895 0006565 170.3643 189.7473 15.50007816601598";

function hoursLater(hours: number) {
  return new Date(START.getTime() + hours * 3_600_000);
}

const EPOCH = new Date("2026-12-26T16:04:20.616Z");

function createResponse(line1 = LINE1, line2 = LINE2) {
  return Response.json({ line1, line2 });
}

// 行末的檢查碼：前 68 字元的數字相加（減號算 1）後取個位數
function withChecksum(line: string) {
  const body = line.slice(0, 68);
  const digits = body.replaceAll("-", "1").replaceAll(/\D/g, "");
  return body + ([...digits].reduce((sum, digit) => sum + Number(digit), 0) % 10);
}

// 只換掉根數時間：兩位數年份加上當年第幾天（START 是第 361 天）
function withEpoch(epoch: string) {
  return withChecksum(LINE1.replace("26360.66968306", epoch));
}

describe("太空站軌道根數", () => {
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

  test("orbit_elements_are_fetched_once_within_ttl", async () => {
    fetchMock.mockImplementation(async () => createResponse());
    const getIssOrbit = createOrbitLoader("iss");

    const first = await getIssOrbit(START);
    await getIssOrbit(hoursLater(3));
    await getIssOrbit(hoursLater(5.9));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first).toEqual({ line1: LINE1, line2: LINE2, epoch: EPOCH });

    await getIssOrbit(hoursLater(6));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("old_orbit_elements_disable_predictions", async () => {
    // 根數時間在 6 天前，之後來源失效
    fetchMock.mockResolvedValueOnce(createResponse(withEpoch("26355.00000000")));
    fetchMock.mockImplementation(async () => new Response("Too Many Requests", { status: 429 }));
    const getIssOrbit = createOrbitLoader("iss");

    expect(await getIssOrbit(START)).not.toBeNull();
    // 剛好 7 天仍可使用
    expect(await getIssOrbit(hoursLater(24))).not.toBeNull();
    // 根數時間已是 8 天前
    expect(await getIssOrbit(hoursLater(2 * 24))).toBeNull();

    // 根數本身超過 7 天時，即使剛擷取成功也視為過舊
    fetchMock.mockResolvedValueOnce(createResponse(withEpoch("26353.00000000")));
    expect(await createOrbitLoader("iss")(START)).toBeNull();
  });

  test("corrupted_orbit_elements_keep_last_good_data", async () => {
    const corrupted: [string, Response][] = [
      ["第一行亂碼", createResponse(`1 ${"?".repeat(67)}`)],
      ["第二行亂碼", createResponse(LINE1, `2 ${"?".repeat(67)}`)],
      ["第一行截斷", createResponse(LINE1.slice(0, 40))],
      ["第二行截斷", createResponse(LINE1, LINE2.slice(0, 20))],
      // 平均運動只剩部分位數，仍算得出位置，但結果是錯的
      ["平均運動截斷", createResponse(LINE1, LINE2.slice(0, 55))],
      // 格式完整、只有一個數字出錯，仍算得出位置
      ["軌道傾角錯一個數字", createResponse(LINE1, LINE2.replace("51.6322", "57.6322"))],
      ["根數時間在兩天後", createResponse(withEpoch("26363.00000000"))],
      ["根數時間在二十年前", createResponse(withEpoch("06360.66968306"))],
    ];

    for (const [reason, response] of corrupted) {
      fetchMock.mockReset();
      fetchMock.mockResolvedValueOnce(createResponse());
      fetchMock.mockResolvedValueOnce(response.clone());
      const getIssOrbit = createOrbitLoader("iss");
      const good = await getIssOrbit(START);
      expect(good, reason).not.toBeNull();

      expect(await getIssOrbit(hoursLater(6)), reason).toEqual(good);
      // 失敗後進入冷卻，不會立刻再請求
      expect(await getIssOrbit(hoursLater(6)), reason).toEqual(good);
      expect(fetchMock, reason).toHaveBeenCalledTimes(2);

      // 從未成功時沒有舊資料可用
      fetchMock.mockResolvedValueOnce(response);
      expect(await createOrbitLoader("iss")(START), reason).toBeNull();
    }
  });

  test("stations_use_separate_sources", async () => {
    // 其中一座的來源失效時，另一座照常
    fetchMock.mockImplementation(async (url) =>
      String(url).includes("wheretheiss") ? createResponse() : new Response(null, { status: 500 }),
    );
    expect(await createOrbitLoader("iss")(START)).not.toBeNull();
    expect(await createOrbitLoader("tiangong")(START)).toBeNull();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "https://api.wheretheiss.at/v1/satellites/25544/tles",
      "https://tle.ivanstanojevic.me/api/tle/54216",
    ]);
  });
});
