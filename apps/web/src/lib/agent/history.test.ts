import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { loader } from "@/routes/api.v1.$";

const ORIGIN = "https://example.com";

function load(search: string) {
  const request = new Request(`${ORIGIN}/api/v1/history${search}`);
  return loader({ request, params: { "*": "history" } });
}

beforeEach(() => {
  // 台北已是 12 月 28 日，洛杉磯還是 12 月 27 日
  vi.useFakeTimers({ now: new Date("2026-12-28T04:00:00Z"), toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

test("history_resource_answers_by_date", async () => {
  const response = await load("?date=07-20&lang=en");
  expect(response.status).toBe(200);
  const { data, meta } = await response.json();
  expect(data).toMatchObject({
    date: "07-20",
    events: [
      {
        id: "apollo-11-landing",
        date: "1969-07-20",
        title: "Apollo 11 lands the first people on the Moon",
        description: expect.stringContaining("20:17 UTC"),
        yearsAgo: 57,
        source: "https://en.wikipedia.org/wiki/Apollo_11",
        relatedPath: "/en/moon-landings?site=apollo-11",
      },
      { id: "viking-1" },
    ],
    next: { date: "07-21", events: [{ id: "first-step" }] },
  });
  // 引用的網頁直接捲到該則；網頁沒有日期參數
  expect(meta.url).toBe(`${ORIGIN}/en/history#apollo-11-landing`);

  // 沒有指定時是所選城市的今天；當天沒有大事時附上下一則
  const today = (await (await load("")).json()).data;
  expect(today).toMatchObject({ date: "12-28", events: [] });
  expect(today.next).toMatchObject({ date: "01-01", daysAfter: 4 });
  expect(today.next.events[0]).toMatchObject({ id: "ceres-discovered", yearsAgo: 226 });
  const inLosAngeles = await (await load("?city=los-angeles")).json();
  expect(inLosAngeles.data.date).toBe("12-27");
  expect(inLosAngeles.meta.url).toBe(`${ORIGIN}/history?city=los-angeles`);

  const leapDay = (await (await load("?date=02-29")).json()).data;
  expect(leapDay.events).toMatchObject([{ id: "reiter-returns", date: "1996-02-29" }]);

  for (const date of ["02-30", "13-01", "7-20", "2027-07-20", "abc", ""]) {
    const invalid = await load(`?date=${date}`);
    expect(invalid.status, date).toBe(400);
    const { error } = await invalid.json();
    expect(error.details, date).toEqual([
      { parameter: "date", message: expect.stringContaining("MM-DD") },
    ]);
  }
});
