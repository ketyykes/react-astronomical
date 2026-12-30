import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { loader } from "@/routes/api.v1.$";

const ORIGIN = "https://example.com";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-30T22:17:00+08:00"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

async function load(slug: string, search = "") {
  const request = new Request(`${ORIGIN}/api/v1/${slug}${search}`);
  const response = await loader({ request, params: { "*": slug } });
  return { status: response.status, ...(await response.json()) };
}

test("sky_api_matches_the_page", async () => {
  const { data, meta } = await load("sky", "?date=2027-01-01&time=21:00");
  expect(data).toMatchObject({
    time: "2027-01-01T21:00:00+08:00",
    light: "night",
    moon: { isAboveHorizon: false },
  });
  const find = (list: { id: string }[], id: string) => list.find((item) => item.id === id);
  // 土星在西方 37 度；木星只有 8 度，仍列出來但標示太低
  expect(find(data.planets, "saturn")).toMatchObject({
    name: "土星",
    altitudeDegrees: 37,
    isHighEnough: true,
  });
  expect(find(data.planets, "jupiter")).toMatchObject({ isHighEnough: false });
  expect(find(data.planets, "mercury")).toBeUndefined();
  expect(find(data.constellations, "ori")).toMatchObject({ name: "獵戶座" });
  expect(find(data.stars, "sirius")).toMatchObject({ name: "天狼星", altitudeDegrees: 30 });
  expect(find(data.constellations, "sco")).toBeUndefined();
  expect(data.brightest[0]).toMatchObject({ id: "sirius", name: "天狼星", magnitude: -1.44 });
  expect(data.brightest).toHaveLength(5);
  expect(meta.url).toBe(`${ORIGIN}/sky?date=2027-01-01&time=21%3A00`);

  // 沒有指定時是現在
  const now = await load("sky", "?city=tokyo&lang=en");
  expect(now.data.time).toBe("2026-12-30T23:17:00+09:00");
  expect(now.meta.url).toBe(`${ORIGIN}/en/sky?city=tokyo`);
  // 白天也算得出位置，但說明看不到
  expect((await load("sky", "?date=2027-01-01&time=12:00")).data).toMatchObject({
    light: "day",
    brightest: [],
  });

  for (const search of ["?date=2027-02-30", "?date=2027-01-01&time=25:00", "?time=21:00"]) {
    expect((await load("sky", search)).status, search).toBe(400);
  }
});

test("planets_api_answers_any_night", async () => {
  const { data, meta } = await load("planets", "?date=2027-02-19");
  expect(data.sunset).toMatch(/^2027-02-19T17:5\d/);
  expect(data.planets[2]).toMatchObject({ id: "mars", isVisible: true, period: "allNight" });
  expect(meta.url).toBe(`${ORIGIN}/planets?date=2027-02-19`);
  expect((await load("planets")).data.sunset).toMatch(/^2026-12-30T17:1\d/);
  expect((await load("planets", "?date=1899-12-31")).status).toBe(400);
});
