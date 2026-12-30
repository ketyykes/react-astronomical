import { describe, expect, test } from "vite-plus/test";

import { getEclipses } from "@/lib/astronomy/eclipses.server";
import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";
import { getUpcomingQuarters } from "@/lib/astronomy/moon.server";
import { getPlanetEvents, getUpcomingPlanetEvents } from "@/lib/astronomy/planet-events.server";
import { getUpcomingEvents } from "@/lib/astronomy/upcoming-events.server";
import { CALENDAR_YEARS, getCalendarYear, parseCalendarYear } from "@/lib/astronomy/year-events";
import { getHighlights, getYearEvents } from "@/lib/astronomy/year-events.server";
import { CITIES, type CityId, resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

const taipei = resolveCity("taipei");

function getEvents(year: number, cityId: CityId) {
  return getYearEvents(year, resolveCity(cityId));
}

/** 2026 到 2035 年的滿月在該時區的日期 */
function getFullMoonDates(timeZone: string): string[] {
  return getUpcomingQuarters(new Date("2025-12-25T00:00:00Z"), 500)
    .filter(({ name }) => name === "full")
    .map(({ time }) => getLocalDate(time, timeZone))
    .filter((date) => date >= "2026" && date < "2036");
}

describe("整年天象", () => {
  test("year_events_cover_every_kind_once", () => {
    const events = getYearEvents(2027, taipei);
    const start = new Date("2027-01-01T00:00:00+08:00");
    const end = new Date("2027-12-31T23:59:59+08:00");

    expect(new Set(events.map(({ id }) => id)).size).toBe(events.length);
    expect(events.map(({ date }) => date)).toEqual(events.map(({ date }) => date).sort());

    const eclipses = events.filter((event) => event.type === "eclipse");
    expect(eclipses.map(({ path }) => path)).toEqual(
      getEclipses(start, end).map(({ slug }) => `/eclipses/${slug}`),
    );
    // 兩次日食都看不到；8 月 2 日的日全食在新加坡與倫敦看得到，遮得最多的地方在埃及
    expect(eclipses.filter(({ local }) => !local)).toMatchObject([
      { date: "2027-02-06", eclipse: { kind: "annular" }, elsewhere: [], region: "south-atlantic" },
      {
        date: "2027-08-02",
        eclipse: { kind: "total" },
        elsewhere: [
          { id: "singapore", kind: "partial" },
          { id: "london", kind: "partial" },
        ],
        region: "EG",
      },
      { date: "2027-08-17", eclipse: { kind: "penumbral" } },
    ]);

    // 日期與首頁、行事曆相同
    const showers = events.filter((event) => event.type === "meteorShower");
    expect(showers.map(({ shower }) => shower).sort()).toEqual(
      METEOR_SHOWERS.map(({ id }) => id).sort(),
    );
    for (const upcoming of getUpcomingEvents(start, taipei, { until: end })) {
      if (upcoming.type === "meteorShower") {
        const shower = showers.find((event) => event.shower === upcoming.id);
        expect(shower?.date, upcoming.id).toBe(getLocalDate(upcoming.begin, taipei.timeZone));
      }
    }

    // 日期與月相頁相同
    const fullMoons = events.filter((event) => event.type === "fullMoon");
    expect(fullMoons).toHaveLength(12);
    expect(fullMoons.map(({ date }) => date)).toEqual(
      getFullMoonDates(taipei.timeZone).filter((date) => date.startsWith("2027")),
    );
    expect(fullMoons[0]).toMatchObject({ date: "2027-01-22", path: "/moon?date=2027-01-22" });

    // 日期與行星頁相同
    const planetEvents = events.filter(
      ({ type }) => type === "opposition" || type === "conjunction" || type === "elongation",
    );
    expect(planetEvents.map(({ begin }) => begin)).toEqual(
      getUpcomingPlanetEvents(start, taipei).map(({ date }) => date),
    );
    expect(events).toContainEqual(
      expect.objectContaining({ planet: "mars", date: "2027-02-19", path: "/mars" }),
    );

    expect(events.filter((event) => event.type === "season")).toMatchObject([
      { season: "marchEquinox", date: "2027-03-21" },
      { season: "juneSolstice", date: "2027-06-21" },
      { season: "septemberEquinox", date: "2027-09-23" },
      { season: "decemberSolstice", date: "2027-12-22" },
    ]);
  });

  test("season_times_match_official_almanac", () => {
    // 中央氣象署 2027 年日曆資料表：04:25、22:11、14:02、10:42；秋分與本站差 1 分鐘
    const official = ["04:25", "22:11", "14:02", "10:42"].map((time, index) =>
      Date.parse(`2027-${["03-21", "06-21", "09-23", "12-22"][index]}T${time}:00+08:00`),
    );
    const seasons = getYearEvents(2027, resolveCity("taipei")).filter(
      ({ type }) => type === "season",
    );
    for (const [index, { begin }] of seasons.entries()) {
      expect(begin.getSeconds()).toBe(0);
      expect(Math.abs(begin.getTime() - official[index])).toBeLessThanOrEqual(60_000);
    }
    expect(seasons[0].begin.getTime()).toBe(official[0]);
    expect(seasons[1].begin.getTime()).toBe(official[1]);
  });

  test("solar_eclipse_duration_covers_whole_path", () => {
    const getEclipse = (date: string) =>
      getEvents(Number(date.slice(0, 4)), "london").find(
        ({ type, id }) => type === "eclipse" && id.endsWith(date),
      );

    // 這兩次日環食在路徑一端最久，比食甚地點（22 秒與 47 秒）長
    expect(getEclipse("2032-05-09")).toMatchObject({ durationSeconds: 42, region: "indian-ocean" });
    expect(getEclipse("2035-03-09")).toMatchObject({ durationSeconds: 86, region: "indian-ocean" });
    expect(getEclipse("2027-08-02")).toMatchObject({ durationSeconds: 383, region: "EG" });
    expect(getEclipse("2029-06-12")).toMatchObject({ durationSeconds: null, region: null });
  });

  test("night_events_are_listed_on_the_evening_they_start", () => {
    const eclipse = { path: "/eclipses/total-lunar-eclipse-2028-12-31" };

    // 台北 12 月 31 日 23:07 開始、1 月 1 日 00:51 食甚；東京開始時已是 1 月 1 日
    expect(getEvents(2028, "taipei").at(-1)).toMatchObject({ ...eclipse, date: "2028-12-31" });
    expect(getEvents(2029, "taipei")).not.toContainEqual(expect.objectContaining(eclipse));
    expect(getEvents(2029, "tokyo")[0]).toMatchObject({ date: "2029-01-01" });
    expect(getEvents(2029, "tokyo")).toContainEqual(expect.objectContaining(eclipse));
    // 倫敦的木星衝在 2 月 11 日 0 點多，屬於 10 日晚上
    expect(getEvents(2027, "london")).toContainEqual(
      expect.objectContaining({ type: "opposition", planet: "jupiter", date: "2027-02-10" }),
    );
  });

  test.each(["taipei", "new-york", "sydney"] as const)(
    "year_events_belong_to_local_year %s",
    (cityId) => {
      const city = resolveCity(cityId);
      const years = CALENDAR_YEARS.map((year) => ({ year, events: getYearEvents(year, city) }));
      for (const { year, events } of years) {
        expect(events.every(({ date }) => date.startsWith(`${year}-`))).toBe(true);
      }

      const all = years.flatMap(({ events }) => events);
      const getCount = (...types: string[]) =>
        all.filter(({ type }) => types.includes(type)).length;
      const start = new Date("2025-12-30T00:00:00Z");
      const end = new Date("2036-01-03T00:00:00Z");

      expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
      expect(getCount("eclipse")).toBe(getEclipses(start, end).length);
      expect(getCount("opposition", "conjunction", "elongation")).toBe(
        [...getPlanetEvents(start, end, city)].length,
      );
      expect(getCount("meteorShower")).toBe(METEOR_SHOWERS.length * CALENDAR_YEARS.length);
      expect(getCount("season")).toBe(4 * CALENDAR_YEARS.length);
      expect(all.filter(({ type }) => type === "fullMoon").map(({ date }) => date)).toEqual(
        getFullMoonDates(city.timeZone),
      );
    },
  );

  test("calendar_year_moves_on_in_december", () => {
    const getYear = (time: string, cityId: CityId = "taipei") =>
      getCalendarYear(new Date(time), resolveCity(cityId));

    expect(getYear("2027-11-30T23:59:59+08:00")).toBe(2027);
    expect(getYear("2027-12-01T00:00:00+08:00")).toBe(2028);
    expect(getYear("2027-12-01T00:00:00+08:00", "new-york")).toBe(2027);
    // 沒有 2036 年
    expect(getYear("2035-12-15T00:00:00Z")).toBe(2035);
  });

  test("only_listed_years_are_accepted", () => {
    expect(parseCalendarYear("2026")).toBe(2026);
    expect(parseCalendarYear("2035")).toBe(2035);
    for (const value of ["2025", "2036", "abc", "02027", "2027.0", "2027 ", "２０２７", ""]) {
      expect(parseCalendarYear(value), value).toBeNull();
    }
  });
});

describe("年度重點", () => {
  // 計算所有城市與年份，機器忙碌時會超過預設的 5 秒
  test("highlights_follow_rules", { timeout: 30_000 }, () => {
    for (const city of CITIES) {
      for (const year of CALENDAR_YEARS) {
        const events = getYearEvents(year, city);
        const highlights = getHighlights(events);
        const label = `${city.id} ${year}`;

        expect(highlights.length, label).toBeGreaterThanOrEqual(1);
        expect(highlights.length, label).toBeLessThanOrEqual(6);
        // 依日期排序
        expect(events.filter((event) => highlights.includes(event))).toEqual(highlights);

        for (const event of highlights) {
          if (event.type === "meteorShower") {
            expect(event.best?.rate, label).toBeGreaterThanOrEqual(50);
            expect(event.best?.interference, label).not.toBe("severe");
          }
          if (event.type === "conjunction") {
            expect(event.separation, label).toBeLessThanOrEqual(1);
            expect(event.view.isVisible, label).toBe(true);
          }
          if (event.type === "eclipse") {
            expect(event.eclipse.kind, label).not.toBe("penumbral");
          }
        }
        // 看得到的日食與本影月食最優先，不會被擠掉
        for (const event of events) {
          if (event.type === "eclipse" && event.local && event.eclipse.kind !== "penumbral") {
            expect(highlights, label).toContain(event);
          }
        }
      }
    }
  });

  test("highlights_of_2027_in_taipei", () => {
    const highlights = getHighlights(getYearEvents(2027, taipei));

    // 雙子座流星雨月光太強；看不到的日環食排在最後，超過 6 項而沒有列入
    expect(highlights).toMatchObject([
      { type: "fullMoon", date: "2027-01-22", widerPercent: 14 },
      { type: "opposition", planet: "mars", date: "2027-02-19" },
      { type: "conjunction", planets: ["venus", "saturn"], date: "2027-05-08" },
      { type: "eclipse", path: "/eclipses/total-solar-eclipse-2027-08-02", local: null },
      { type: "meteorShower", shower: "perseids" },
      { type: "conjunction", planets: ["venus", "mars"], date: "2027-11-25" },
    ]);
  });

  test("closest_conjunctions_are_preferred", () => {
    // 2028 年只剩一個名額，水星與木星相距 0.95 度，金星與木星 0.61 度
    const conjunctions = getHighlights(getYearEvents(2028, taipei)).filter(
      ({ type }) => type === "conjunction",
    );
    expect(conjunctions).toMatchObject([{ planets: ["venus", "jupiter"], date: "2028-11-10" }]);
  });
});
