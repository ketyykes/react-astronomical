import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { loader } from "@/routes/api.v1.$";

const NOW = new Date("2026-12-30T05:00:00Z");

function createRecord(id: string, net: string, status: string) {
  return {
    id,
    status: { abbrev: status },
    net,
    net_precision: { abbrev: "MIN" },
    launch_service_provider: { name: "Avio S.p.A" },
    rocket: { configuration: { name: "Vega-C" } },
    mission: { name: "IRIDE 1", description: null, orbit: { abbrev: "LEO" } },
    pad: { location: { name: "Guiana Space Centre, French Guiana" } },
  };
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({
        results: [
          createRecord("failed", "2026-12-28T09:44:00Z", "Failure"),
          createRecord("done", "2026-12-29T09:44:00Z", "Success"),
          createRecord("waiting", "2026-12-30T03:00:00Z", "Go"),
          createRecord("next", "2027-01-02T17:38:00Z", "Go"),
        ],
      }),
    ),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("launch_api_has_recent_results", async () => {
  const request = new Request("https://example.com/api/v1/launches");
  const response = await loader({ request, params: { "*": "launches" } });
  expect(response.status).toBe(200);
  const { data } = await response.json();

  expect(data.nextLaunchId).toBe("next");
  expect(data.launches).toMatchObject([
    { id: "next", pageUrl: "https://spacelaunchnow.app/launch/next" },
  ]);
  expect(data.recentLaunches).toMatchObject([
    { id: "waiting", result: null },
    { id: "done", result: "Success", timePrecision: "exact", time: "2026-12-29T17:44:00+08:00" },
    { id: "failed", result: "Failure" },
  ]);
});
