import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { loader } from "@/routes/api.v1.$";

const ORIGIN = "https://example.com";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-30T12:00:00Z"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

async function load(slug: string, search = "") {
  const request = new Request(`${ORIGIN}/api/v1/${slug}${search}`);
  const response = await loader({ request, params: { "*": slug } });
  return { status: response.status, ...(await response.json()) };
}

test("moon_api_matches_the_page", async () => {
  const { data, meta } = await load("moon");
  // 今晚：台北 23:51 月出，看得到下半夜的下弦月
  expect(data.now).toMatchObject({ phase: "lastQuarter", isAboveHorizon: false });
  expect(data.night).toMatchObject({
    date: "2026-12-30",
    visibility: "afterRise",
    phase: "lastQuarter",
    phaseName: "下弦月",
    lunarDate: { month: 11, day: 22, isLeapMonth: false },
    festival: null,
  });
  expect(data.night.moonrise).toMatch(/^2026-12-30T23:5\d:00\+08:00$/);
  expect(data.night.moonset).toMatch(/^2026-12-31T11:4\d:00\+08:00$/);
  expect(data.now.moonrise).toBe(data.night.moonrise);
  expect(data.upcomingPhases[0]).toEqual({
    phase: "lastQuarter",
    phaseName: "下弦月",
    time: "2026-12-31T02:59:00+08:00",
  });
  expect(data.calendar.month).toBe("2026-12");
  expect(meta.url).toBe(`${ORIGIN}/moon`);
});

test("moon_api_answers_any_date", async () => {
  const { data, meta } = await load("moon", "?date=2027-09-15&lang=en");
  expect(data.night).toMatchObject({
    visibility: "all",
    lunarDate: { month: 8, day: 15, isLeapMonth: false },
    festival: "midAutumn",
  });
  expect(data.night.illuminationFraction).toBeGreaterThan(0.99);
  // 天文館年鑑：望在隔天 07:03
  expect(data.calendar.month).toBe("2027-09");
  expect(data.calendar.days[15]).toMatchObject({
    date: "2027-09-16",
    phase: "full",
    phaseTime: "2027-09-16T07:03:00+08:00",
    lunarDate: { month: 8, day: 16, isLeapMonth: false },
  });
  expect(data.calendar.days[15].moonrise).toMatch(/^2027-09-16T17:5\d:00\+08:00$/);
  expect(meta.url).toBe(`${ORIGIN}/en/moon?date=2027-09-15`);

  // 沒有月出或月落的日子是 null；月份可以和日期不同
  const january = (await load("moon", "?month=2027-01&date=2027-09-15")).data;
  expect(january.night.date).toBe("2027-09-15");
  expect(january.calendar.days[28]).toMatchObject({ date: "2027-01-29", moonrise: null });
  expect(january.calendar.days[15]).toMatchObject({ date: "2027-01-16", moonset: null });
  expect((await load("moon", "?date=2028-07-06")).data.night.lunarDate).toEqual({
    month: 5,
    day: 14,
    isLeapMonth: true,
  });

  for (const search of ["?date=2027-02-30", "?date=1899-12-31", "?month=2027-13"]) {
    expect((await load("moon", search)).status, search).toBe(400);
  }
});

test("full_moons_api_lists_a_year", async () => {
  const { data, meta } = await load("full-moons", "?year=2027");
  expect(data.fullMoons).toHaveLength(12);
  expect(data.newMoons).toHaveLength(13);
  expect(data.fullMoons[0]).toMatchObject({
    time: "2027-01-22T20:17:00+08:00",
    lunarDate: { month: 12, day: 15, isLeapMonth: false },
    isLargest: true,
    isSmallest: false,
    isSupermoon: true,
    isBlueMoon: false,
    eclipse: null,
  });
  // 天文館年鑑：357,644 公里
  expect(Math.abs(data.fullMoons[0].distanceKm - 357_644)).toBeLessThan(50);
  expect(data.fullMoons[1].eclipse).toEqual({
    kind: "penumbral",
    isVisibleFromCity: true,
    id: "penumbral-lunar-eclipse-2027-02-20",
  });
  expect(data.newMoons[7].eclipse).toMatchObject({ kind: "total", isVisibleFromCity: false });
  expect(data.midAutumn).toEqual({ date: "2027-09-15", fullMoon: "2027-09-16T07:03:00+08:00" });
  expect(meta.url).toBe(`${ORIGIN}/moon/2027`);

  // 沒有指定年份時是今年
  const current = await load("full-moons", "?city=london&lang=en");
  expect(current.data.year).toBe(2026);
  expect(current.meta.url).toBe(`${ORIGIN}/en/moon/2026?city=london`);
  expect(current.data.fullMoons.filter(({ isBlueMoon }: any) => isBlueMoon)).toMatchObject([
    { time: "2026-05-31T09:45:00+01:00" },
  ]);
  for (const search of ["?year=2025", "?year=2051", "?year=abc"]) {
    expect((await load("full-moons", search)).status, search).toBe(400);
  }
});
