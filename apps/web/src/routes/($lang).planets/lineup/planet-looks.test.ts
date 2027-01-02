import { expect, test } from "vite-plus/test";

import { resolveCity } from "@/lib/cities";

import { getIllumination, getLook, getPeaks, LOOK_DAYS, PLANET_IDS } from "./planet-looks";
import horizons from "./planet-looks-horizons.json";
import { getPlanetLooks } from "./planet-looks.server";

const TAIPEI = resolveCity("taipei");
const DAY = 86_400_000;
const START = new Date("2027-01-10T12:00:00Z");
const looks = getPlanetLooks(START, TAIPEI);

test("size_and_phase_match_horizons", () => {
  let compared = 0;
  for (const id of PLANET_IDS) {
    for (const [date, diameter, percent] of horizons[id] as [string, number, number][]) {
      const day = (Date.parse(date) - START.getTime()) / DAY;
      const look = getLook(looks, id, day);
      // 取樣之間的日子也要準
      expect(Math.abs(look.diameter - diameter), `${id} ${date}`).toBeLessThan(0.1);
      expect(Math.abs(getIllumination(look) * 100 - percent), `${id} ${date}`).toBeLessThan(2.5);
      compared += 1;
    }
  }
  expect(compared).toBeGreaterThan(60);
});

test("first_and_last_days_are_as_accurate_as_the_rest", () => {
  // 金星在 2030-01-06 內合，開頭幾天的大小變得快；木星在 2034 年 10 月衝前後
  for (const [id, start, days] of [
    ["venus", "2030-01-03T12:00:00Z", [2, 4, 7]],
    ["jupiter", "2033-10-07T12:00:00Z", [345, 349, 355]],
  ] as const) {
    const date = new Date(start);
    const edges = getPlanetLooks(date, TAIPEI);
    for (const day of days) {
      const exact = getPlanetLooks(new Date(date.getTime() + day * DAY), TAIPEI);
      const difference = getLook(edges, id, day).diameter - getLook(exact, id, 0).diameter;
      expect(Math.abs(difference), `${id} ${day}`).toBeLessThan(0.1);
    }
  }
});

test("looks_do_not_depend_on_the_city", () => {
  // 以天球的北方為上，和從哪裡看無關
  const sydney = getPlanetLooks(START, resolveCity("sydney"));
  for (const id of PLANET_IDS) {
    for (const day of [0, 100, 355]) {
      const [a, b] = [getLook(looks, id, day), getLook(sydney, id, day)];
      a.sun.forEach((value, i) => expect(value).toBeCloseTo(b.sun[i], 1));
      expect(Math.abs(a.axisAngle - b.axisAngle)).toBeLessThan(0.3);
    }
  }
});

test("mars_is_largest_around_opposition_and_shrinks", () => {
  const peaks = getPeaks(looks);
  // 2027-02-19 衝，最接近地球是隔天
  expect(Math.abs(peaks.mars! - 41)).toBeLessThan(5);
  expect(getLook(looks, "mars", peaks.mars!).diameter).toBeCloseTo(13.8, 1);
  expect(getLook(looks, "mars", LOOK_DAYS).diameter).toBeLessThan(6);
  // 水星最近時背光；天王星與海王星的變化小到看不出來
  expect(peaks.mercury).toBeUndefined();
  expect(peaks.uranus).toBeUndefined();
  expect(peaks.neptune).toBeUndefined();
});

test("direction_never_jumps_between_samples", () => {
  for (const id of PLANET_IDS) {
    for (let day = 1; day <= LOOK_DAYS; day += 1) {
      const [before, after] = [getLook(looks, id, day - 1), getLook(looks, id, day)];
      const change = Math.hypot(...after.sun.map((value, i) => value - before.sun[i]));
      // 水星在下合前後一天可以轉三十度
      expect(change, `${id} ${day}`).toBeLessThan(0.6);
      expect(Math.abs(after.axisAngle - before.axisAngle), `${id} ${day}`).toBeLessThan(3);
    }
  }
});
