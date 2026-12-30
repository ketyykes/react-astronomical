import { expect, test } from "vite-plus/test";

import { getRetrogrades } from "./retrogrades.server";

const toMinute = (time: string) => Date.parse(time) / 60_000;

test("mercury_retrogrades_match_published_times", () => {
  const { mercury, others } = getRetrogrades(new Date("2026-12-30T00:00:00Z"), 4);
  // 公開的 2027 年時刻：2/9 9:36、10/7 7:37（太平洋時間）開始，3/3 7:32（美東時間）結束
  for (const [actual, published] of [
    [mercury[0].start, "2027-02-09T17:36:00Z"],
    [mercury[0].end, "2027-03-03T12:32:00Z"],
    [mercury[2].start, "2027-10-07T14:37:00Z"],
  ] as const) {
    expect(Math.abs(actual.getTime() / 60_000 - toMinute(published))).toBeLessThanOrEqual(5);
  }
  expect(mercury.map(({ start }) => start.toISOString().slice(0, 10)).slice(0, 3)).toEqual([
    "2027-02-09",
    "2027-06-10",
    "2027-10-07",
  ]);

  // 其他行星每顆一次，正在逆行的也列入；EarthSky：火星 2027-01-10 開始
  expect(others.map(({ planet }) => planet)).toEqual([
    "uranus",
    "jupiter",
    "mars",
    "neptune",
    "saturn",
    "venus",
  ]);
  expect(others[2].start.toISOString().slice(0, 10)).toBe("2027-01-10");

  // 逆行期間列出目前這一次，結束後換下一次
  expect(getRetrogrades(new Date("2027-02-20T00:00:00Z"), 1).mercury[0].end).toEqual(
    mercury[0].end,
  );
  expect(getRetrogrades(new Date("2027-03-04T00:00:00Z"), 1).mercury[0].start).toEqual(
    mercury[1].start,
  );
});
