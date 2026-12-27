import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { createIssOrbitLoader } from "@/lib/astronomy/iss-orbit.server";

const START = new Date("2026-12-27T00:00:00Z");
const LINE1 = "1 25544U 98067A   26360.66968306  .00005637  00000+0  10664-3 0  9991";
const LINE2 = "2 25544  51.6322  67.3895 0006565 170.3643 189.7473 15.50007816601598";

function hoursLater(hours: number) {
  return new Date(START.getTime() + hours * 3_600_000);
}

// 只保留來源回應中會用到的欄位；tle_timestamp 是以秒計的根數時間
function createResponse(epoch: Date) {
  return Response.json({ tle_timestamp: epoch.getTime() / 1000, line1: LINE1, line2: LINE2 });
}

describe("國際太空站軌道根數", () => {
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
    fetchMock.mockImplementation(async () => createResponse(hoursLater(-10)));
    const getIssOrbit = createIssOrbitLoader();

    const first = await getIssOrbit(START);
    await getIssOrbit(hoursLater(3));
    await getIssOrbit(hoursLater(5.9));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first).toEqual({ line1: LINE1, line2: LINE2, epoch: hoursLater(-10) });

    await getIssOrbit(hoursLater(6));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("old_orbit_elements_disable_predictions", async () => {
    // 根數時間在 6 天前，之後來源失效
    fetchMock.mockResolvedValueOnce(createResponse(hoursLater(-6 * 24)));
    fetchMock.mockImplementation(async () => new Response("Too Many Requests", { status: 429 }));
    const getIssOrbit = createIssOrbitLoader();

    expect(await getIssOrbit(START)).not.toBeNull();
    // 剛好 7 天仍可使用
    expect(await getIssOrbit(hoursLater(24))).not.toBeNull();
    // 根數時間已是 8 天前
    expect(await getIssOrbit(hoursLater(2 * 24))).toBeNull();

    // 根數本身超過 7 天時，即使剛擷取成功也視為過舊
    fetchMock.mockResolvedValueOnce(createResponse(hoursLater(-8 * 24)));
    expect(await createIssOrbitLoader()(START)).toBeNull();
  });
});
