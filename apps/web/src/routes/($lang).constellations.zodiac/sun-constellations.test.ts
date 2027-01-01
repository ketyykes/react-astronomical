import { expect, test } from "vite-plus/test";

import { addDays, FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";

import { getSunConstellations } from "./sun-constellations.server";

const TAIPEI = resolveCity("taipei");
const NOW = new Date("2027-01-02T04:00:00Z");

test("sun_passes_thirteen_constellations_in_a_year", () => {
  const { date, today, sign, constellations } = getSunConstellations(null, TAIPEI, NOW);

  expect([date, today]).toEqual(["2027-01-02", "2027-01-02"]);
  expect(sign).toBe("cap");
  // 中午以後才越過界線的，從隔天算起，例如 11 月 30 日 19:46 進入蛇夫座
  expect(constellations.map(({ id, from, days }) => [id, from, days])).toEqual([
    ["sgr", "2026-12-19", 33],
    ["cap", "2027-01-21", 27],
    ["aqr", "2027-02-17", 24],
    ["psc", "2027-03-13", 38],
    ["ari", "2027-04-20", 25],
    ["tau", "2027-05-15", 38],
    ["gem", "2027-06-22", 30],
    ["cnc", "2027-07-22", 21],
    ["leo", "2027-08-12", 37],
    ["vir", "2027-09-18", 44],
    ["lib", "2027-11-01", 23],
    ["sco", "2027-11-24", 7],
    ["oph", "2027-12-01", 18],
  ]);
  // 占星的星座從冬至、春分這些節氣開始
  expect(constellations[0].sign).toEqual({ from: "2026-11-23", to: "2026-12-21" });
  expect(constellations.at(-1)!.sign).toBeNull();
});

test("periods_are_continuous_for_any_date", () => {
  for (const city of [TAIPEI, resolveCity("new-york")]) {
    for (let date = FIRST_DATE; date <= LAST_DATE; date = addDays(date, 1999)) {
      const { constellations, sign } = getSunConstellations(date, city, NOW);
      expect(constellations[0].from <= date && date <= constellations[0].to, date).toBe(true);
      expect(new Set(constellations.map(({ id }) => id)).size, date).toBe(13);
      constellations.slice(1).forEach(({ from }, index) => {
        expect(from, date).toBe(addDays(constellations[index].to, 1));
      });
      // 占星的期間都在同名的星座之前開始，長度是 29 到 32 天
      for (const { from, sign: period } of constellations) {
        if (!period) continue;
        expect(period.from < from, date).toBe(true);
        const days = (Date.parse(period.to) - Date.parse(period.from)) / 86_400_000 + 1;
        expect(days, date).toBeGreaterThanOrEqual(29);
        expect(days, date).toBeLessThanOrEqual(32);
      }
      const today = constellations.find(({ id }) => id === sign)!;
      expect(today, date).toBeDefined();
    }
  }
});
