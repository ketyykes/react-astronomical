import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { loader } from "@/routes/api.v1.$";

const ORIGIN = "https://example.com";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-31T16:00:00+08:00"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

function load(search: string) {
  const request = new Request(`${ORIGIN}/api/v1/street-sunsets${search}`);
  return loader({ request, params: { "*": "street-sunsets" } });
}

test("street_sunsets_api_lists_a_year", async () => {
  // 沒有指定年份時是下一次懸日的那一年，不是今年
  const { data, meta } = await (await load("")).json();
  expect(data.year).toBe(2027);
  expect(data.events).toHaveLength(16);
  expect(data.events[0]).toEqual({
    street: {
      id: "nanping",
      name: "南平路",
      place: "桃園市桃園區",
      section: "經國路以西",
      azimuthDegrees: 245,
    },
    days: [
      { date: "2027-01-14", time: "2027-01-14T17:09:00+08:00" },
      { date: "2027-01-15", time: "2027-01-15T17:08:00+08:00" },
      { date: "2027-01-16", time: "2027-01-16T17:07:00+08:00" },
    ],
  });
  expect(meta.url).toBe(`${ORIGIN}/sun/street-sunsets`);

  const other = await (await load("?year=2030&lang=en")).json();
  expect(other.data.year).toBe(2030);
  expect(other.data.events[0].street.name).toBe("Nanping Road");
  expect(other.meta.url).toBe(`${ORIGIN}/en/sun/street-sunsets?year=2030`);
});

test("street_sunsets_api_rejects_invalid_input", async () => {
  for (const search of ["?year=2024", "?year=2051", "?year=abc", "?city=taipei"]) {
    expect((await load(search)).status, search).toBe(400);
  }
});
