import { expect, test } from "vite-plus/test";

import { addDays } from "@/lib/calendar-date";
import { CITIES, resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

import { getNextSeason, getPlanetSeasons } from "./planet-seasons.server";
import { getPlanetNight } from "./planets.server";
import { getAfternoon } from "./tonight.server";

const TAIPEI = resolveCity("taipei");

test("seasons_match_the_planets_page", () => {
  // 每個城市取一年中間隔的幾晚，與行星頁當晚的結果比對
  for (const city of CITIES) {
    const { planets } = getPlanetSeasons("2027-01-01", city);
    for (let night = "2027-01-01"; night < "2028-01-01"; night = addDays(night, 23)) {
      const tonight = getPlanetNight(getAfternoon(night, city), city);
      for (const { id, beforeMidnight, afterMidnight } of planets) {
        const label = `${city.id} ${id} ${night}`;
        const isIn = (spans: typeof beforeMidnight) =>
          spans.some(({ first, last }) => first <= night && night <= last);
        const planet = tonight.planets.find((item) => item.id === id)!;
        expect(isIn(beforeMidnight) || isIn(afterMidnight), label).toBe(planet.isVisible);
        if (!planet.isVisible) continue;
        // 半夜前 5 分鐘以上就算午夜前
        const fiveMinutesIn = new Date(planet.start.getTime() + 5 * 60_000 - 1);
        const fiveMinutesLeft = new Date(planet.end.getTime() - 5 * 60_000 + 1);
        expect(isIn(beforeMidnight), label).toBe(
          getLocalDate(fiveMinutesIn, city.timeZone) === night,
        );
        expect(isIn(afterMidnight), label).toBe(
          getLocalDate(fiveMinutesLeft, city.timeZone) > night,
        );
      }
    }
  }
}, 30_000);

test("seasons_are_clipped_to_one_year", () => {
  const { from, to, planets } = getPlanetSeasons("2026-12-31", TAIPEI);
  expect([from, to]).toEqual(["2026-12-31", "2027-12-30"]);
  expect(planets.map(({ id }) => id)).toEqual(["mercury", "venus", "mars", "jupiter", "saturn"]);
  const venus = planets[1];
  expect(venus.beforeMidnight).toEqual([
    { first: "2027-11-09", last: "2027-12-30", hasStarted: false, continues: true },
  ]);
  expect(venus.afterMidnight).toEqual([
    { first: "2026-12-31", last: "2027-05-04", hasStarted: true, continues: false },
  ]);
  // 倫敦的水星接下來一年都不到 10 度高
  expect(getPlanetSeasons("2026-12-31", resolveCity("london")).planets[0]).toEqual({
    id: "mercury",
    beforeMidnight: [],
    afterMidnight: [],
  });
  // 資料到 2035 年底為止
  expect(getPlanetSeasons("2035-06-01", TAIPEI).to).toBe("2035-12-31");
});

test("next_season_after_a_hidden_night", () => {
  expect(getNextSeason("mercury", "2026-12-31", TAIPEI)).toEqual({
    night: "2027-01-30",
    session: "beforeMidnight",
  });
  expect(getNextSeason("venus", "2027-07-01", TAIPEI)).toEqual({
    night: "2027-11-09",
    session: "beforeMidnight",
  });
  expect(getNextSeason("mercury", "2026-12-31", resolveCity("london"))?.night).toBe("2028-05-03");
  // 資料涵蓋之前與之後不寫
  expect(getNextSeason("venus", "2020-07-01", TAIPEI)).toBeNull();
  expect(getNextSeason("venus", "2035-12-31", TAIPEI)).toBeNull();
});
