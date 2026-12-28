import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { getIssPosition } from "@/lib/astronomy/iss-track";
import { getIssTrack } from "@/lib/astronomy/iss-track.server";
import { getRegionCode } from "@/lib/world/region";
import { loader } from "@/routes/api.v1.$";

const NOW = new Date("2026-12-27T10:00:00Z");
// 2026-12-27 取自 wheretheiss.at 的真實根數
const LINE1 = "1 25544U 98067A   26360.66968306  .00005637  00000+0  10664-3 0  9991";
const LINE2 = "2 25544  51.6322  67.3895 0006565 170.3643 189.7473 15.50007816601598";

// 軌道根數會快取在模組內，因此不與 api.test.ts 的來源失效測試放在同一個檔案
beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ line1: LINE1, line2: LINE2 })),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("iss_endpoint_returns_current_position", async () => {
  const request = new Request("https://example.com/api/v1/iss?city=tokyo&lang=en");
  const response = await loader({ request, params: { "*": "iss" } });
  expect(response.status).toBe(200);
  const { currentPosition } = (await response.json()).data;

  // 頁面以同一組函式取得位置
  const track = getIssTrack(NOW, { line1: LINE1, line2: LINE2, epoch: NOW });
  const expected = getIssPosition(track, NOW.getTime());
  expect(currentPosition).toEqual({
    asOf: "2026-12-27T19:00:00+09:00",
    latitude: Number(expected.latitude.toFixed(2)),
    longitude: Number(expected.longitude.toFixed(2)),
    altitudeKm: Math.round(expected.altitudeKm),
    speedKmh: Math.round(expected.speedKmh),
    isSunlit: expected.isSunlit,
    region: expect.stringMatching(/^[A-Z]/),
  });
  // 名稱來自語系檔或 Intl，這裡只確認不是沒有翻譯的代碼
  expect(currentPosition.region).not.toBe(getRegionCode(expected.latitude, expected.longitude));
});
