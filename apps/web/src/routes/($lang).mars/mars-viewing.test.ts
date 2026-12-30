import { expect, test } from "vite-plus/test";

import { getNextOppositions } from "@/lib/astronomy/mars.server";
import { getSinglePlanetNight } from "@/lib/astronomy/planets.server";
import { resolveCity } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

import { getMarsNights } from "./mars-viewing.server";

test("mars_nights_follow_the_city", () => {
  const now = new Date("2026-12-30T12:00:00Z");
  const [{ time }] = getNextOppositions(now, 1);
  const taipei = resolveCity("taipei");
  const { tonight, opposition } = getMarsNights(now, time, taipei);

  expect(tonight.date).toBe("2026-12-30");
  expect(tonight.planet).toEqual(getSinglePlanetNight("mars", now, taipei));
  // 臺北市立天文館的年鑑：2027-02-19 23:51 衝
  expect(opposition?.date).toBe("2027-02-19");
  const { planet } = opposition!;
  if (!planet.isVisible) throw new Error("Mars should be visible");
  const format = (date: Date) => formatTime(date, "zh-TW", taipei.timeZone);
  expect([planet.start, planet.end, planet.bestTime].map(format)).toEqual([
    "18:32",
    "05:57",
    "00:14",
  ]);
  expect(planet.altitude).toBeGreaterThan(80);

  // 雪梨在南半球，火星在北方；衝的時刻是當地 2 月 20 日凌晨，仍是前一天晚上
  const sydney = getMarsNights(now, time, resolveCity("sydney")).opposition!;
  expect(sydney.date).toBe("2027-02-19");

  // 離下一次衝還很久時不列
  expect(
    getMarsNights(new Date("2027-06-01T12:00:00Z"), new Date("2029-03-25T00:00:00Z"), taipei)
      .opposition,
  ).toBeNull();
});
