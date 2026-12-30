import { expect, test } from "vite-plus/test";

import { addDays } from "@/lib/calendar-date";
import { CITIES, resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

import { getPlanetParades } from "./planet-parades.server";
import { getPlanetNight, getPlanetPosition } from "./planets.server";
import { getAfternoon } from "./tonight.server";

const START = new Date("2026-12-31T00:00:00+08:00");
const MINUTE = 60_000;

test("parades_match_the_planets_page", () => {
  for (const city of CITIES) {
    for (const { segments, session } of getPlanetParades(START, city, 20).parades) {
      for (const { start, end, planets, best } of segments) {
        const label = `${city.id} ${best.night}`;
        expect(planets.length, label).toBeGreaterThanOrEqual(4);
        expect(start <= end, label).toBe(true);

        // 同時看得到的時間，就是那一晚的頁面上各行星時段的交集
        const night = getPlanetNight(getAfternoon(best.night, city), city);
        const windows = night.planets.flatMap((planet) =>
          planet.isVisible && (planets as string[]).includes(planet.id) ? [planet] : [],
        );
        expect(windows, label).toHaveLength(planets.length);
        const from = Math.max(...windows.map((item) => item.start.getTime()));
        const to = Math.min(...windows.map((item) => item.end.getTime()));
        expect(new Date(from).toISOString(), label).toBe(best.start);
        expect(new Date(to).toISOString(), label).toBe(best.end);
        expect(to - from, label).toBeGreaterThanOrEqual(5 * MINUTE);

        // 清晨的日期是當天早上
        const date = getLocalDate(new Date(best.start), city.timeZone);
        expect(date, label).toBe(session === "morning" ? addDays(best.night, 1) : best.night);
      }
    }
  }
}, 30_000);

test("complete_parades_have_all_five_planets", () => {
  const taipei = resolveCity("taipei");
  const { complete } = getPlanetParades(START, taipei, 4);
  expect(complete).toMatchObject({ date: "2028-10-23", session: "morning", night: "2028-10-22" });
  for (const time of [complete!.start, complete!.end]) {
    for (const id of ["mercury", "venus", "mars", "jupiter", "saturn"] as const) {
      expect(getPlanetPosition(id, new Date(time), taipei).altitude, id).toBeGreaterThanOrEqual(10);
    }
  }
  // 過去的不再列出
  const later = getPlanetParades(new Date("2028-10-24T00:00:00+08:00"), taipei, 4);
  expect(later.complete).toBeNull();
  expect(later.parades[0].segments.at(-1)!.end).toBe("2028-11-07");
  expect(getPlanetParades(new Date("2036-01-01T00:00:00Z"), taipei, 4).parades).toEqual([]);
});
