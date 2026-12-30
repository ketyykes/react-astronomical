import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { loadSpotNights } from "@/lib/stargazing-spots/spot-nights.server";
import { loader } from "@/routes/api.v1.$";

const NOW = Date.parse("2027-01-07T15:00:00+08:00");
const HOUR = 3_600_000;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  // 愈北邊雲愈多
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const latitude = Number(
        new URL(input instanceof Request ? input.url : input).searchParams.get("lat"),
      );
      return Response.json({
        properties: {
          meta: { updated_at: new Date(NOW).toISOString() },
          timeseries: Array.from({ length: 80 }, (_, index) => ({
            time: new Date(NOW + index * HOUR).toISOString(),
            data: {
              instant: { details: { cloud_area_fraction: (latitude - 21) * 10 } },
              next_1_hours: {},
            },
          })),
        },
      });
    }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function load(search = "") {
  const request = new Request(`https://example.com/api/v1/stargazing-spots${search}`);
  return loader({ request, params: { "*": "stargazing-spots" } });
}

test("spots_api_matches_the_page", async () => {
  const response = await load();
  expect(response.status).toBe(200);
  const { data } = await response.json();
  const page = await loadSpotNights(new Date(NOW));

  expect(data.clearestSpot).toBe("longpan");
  expect(page.clearest?.id).toBe(data.clearestSpot);
  expect(data.spots.map(({ id }: { id: string }) => id)).toEqual(
    page.spots.map(({ spot }) => spot.id),
  );
  const longpan = data.spots[0];
  expect(longpan).toMatchObject({
    name: "龍磐公園",
    elevationMeters: null,
    officialUrl: expect.stringMatching(/^https:/),
  });
  // 開放與管制會過期，只給官方頁面
  for (const field of ["access", "notice"]) expect(longpan).not.toHaveProperty(field);
  expect(data).not.toHaveProperty("accessCheckedOn");
  expect(longpan.nights[0]).toMatchObject({
    date: "2027-01-07",
    rating: "good",
    bestWindow: { start: expect.stringMatching(/^2027-01-07T18:1\d:00\+08:00$/) },
  });

  const single = await (await load("?spot=tataka&lang=en")).json();
  expect(single.data.spots).toMatchObject([{ id: "tataka", name: "Tataka" }]);
  expect((await load("?spot=taipei")).status).toBe(400);
});
