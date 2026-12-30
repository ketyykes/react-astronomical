import { describe, expect, test } from "vite-plus/test";

import { getSinglePlanetNight } from "@/lib/astronomy/planets.server";
import { getUpcomingEvents } from "@/lib/astronomy/upcoming-events.server";
import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

import { getYearEvents } from "./year-events.server";

const HOUR = 3_600_000;
const taipei = resolveCity("taipei");

describe("天象時間表", () => {
  test("events_are_sorted_by_time", () => {
    const events = getUpcomingEvents(new Date("2026-12-28T00:00:00+08:00"), taipei, { count: 5 });

    expect(events).toHaveLength(5);
    expect(events[0]).toMatchObject({
      type: "meteorShower",
      id: "quadrantids",
      year: 2027,
      path: "/meteor-showers/quadrantids",
    });
    expect(events[1]).toMatchObject({ type: "fullMoon", path: "/moon?date=2027-01-22" });
    expect(getLocalDate(events[1].time, taipei.timeZone)).toBe("2027-01-22");
    const begins = events.map((event) => event.begin.getTime());
    expect(begins).toEqual([...begins].sort((a, b) => a - b));
  });

  test("events_exclude_eclipses_not_visible", () => {
    const getEclipseDates = (cityId: string) =>
      getUpcomingEvents(new Date("2027-01-01T00:00:00Z"), resolveCity(cityId), {
        until: new Date("2027-12-31T23:59:59Z"),
      })
        .filter((event) => event.type === "solarEclipse" || event.type === "lunarEclipse")
        .map((event) => event.time.toISOString().slice(0, 10));

    expect(getEclipseDates("taipei")).not.toContain("2027-08-02");
    expect(getEclipseDates("london")).toContain("2027-08-02");
    // 2027-02-20 是半影月食，不列入
    expect(getEclipseDates("london")).not.toContain("2027-02-20");
  });

  test("events_include_mars_opposition", () => {
    const events = getUpcomingEvents(new Date("2026-12-28T00:00:00+08:00"), taipei, {
      until: new Date("2027-12-28T00:00:00+08:00"),
    });
    const oppositions = events.filter((event) => event.type === "marsOpposition");

    expect(oppositions).toHaveLength(1);
    const [opposition] = oppositions;
    expect(opposition).toMatchObject({ id: "mars-opposition-2027-02-19", path: "/mars" });
    expect(opposition.magnitude).toBeCloseTo(-1.2, 1);
    // 衝在台北 2 月 19 日 23:44，落在當夜看得到的時段之間
    expect(getLocalDate(opposition.begin, taipei.timeZone)).toBe("2027-02-19");
    expect(getLocalDate(opposition.end, taipei.timeZone)).toBe("2027-02-20");
    expect(opposition.end.getTime() - opposition.begin.getTime()).toBeGreaterThan(10 * HOUR);

    // 衝的時刻已過、當夜還沒結束時仍要列出
    const [ongoing] = getUpcomingEvents(new Date(opposition.time.getTime() + HOUR), taipei, {
      count: 1,
    });
    expect(ongoing.id).toBe(opposition.id);
  });

  test("events_include_visible_planet_events", () => {
    const getPlanetEvents = (cityId: string) => {
      const city = resolveCity(cityId);
      return getUpcomingEvents(new Date("2027-01-01T00:00:00Z"), city, {
        until: new Date("2028-01-01T00:00:00Z"),
      })
        .filter((event) => event.type === "conjunction" || event.type === "opposition")
        .map(({ id, path, begin, end }) => ({
          id,
          path,
          date: getLocalDate(begin, city.timeZone),
          hours: (end.getTime() - begin.getTime()) / HOUR,
        }));
    };
    // 衝連到那一晚，相合連到看得到那一刻的星空
    const night = (date: string) => ({ path: `/planets?date=${date}` });
    const sky = (date: string) => ({ path: expect.stringMatching(`^/sky\\?date=${date}&time=`) });

    // 8 月 26 日金星與木星相合時離太陽太近；大距、天王星衝與海王星衝只列在行星頁
    const inTaipei = getPlanetEvents("taipei");
    expect(inTaipei).toMatchObject([
      { id: "jupiter-opposition-2027-02-11", ...night("2027-02-11"), date: "2027-02-11" },
      {
        id: "mars-jupiter-conjunction-2027-03-31",
        ...sky("2027-03-31"),
        date: "2027-03-31",
        hours: 1,
      },
      {
        id: "venus-saturn-conjunction-2027-05-07",
        ...sky("2027-05-08"),
        date: "2027-05-08",
        hours: 1,
      },
      { id: "saturn-opposition-2027-10-18", ...night("2027-10-18"), date: "2027-10-18" },
      {
        id: "venus-mars-conjunction-2027-11-25",
        ...sky("2027-11-25"),
        date: "2027-11-25",
        hours: 1,
      },
    ]);
    // 衝的當夜看得到的時段
    expect(inTaipei[0].hours).toBeGreaterThan(10);

    // 倫敦的 5 月與 11 月相合都太低；兩次衝的時刻在當地深夜，屬於前一天晚上
    expect(getPlanetEvents("london")).toMatchObject([
      { id: "jupiter-opposition-2027-02-11", ...night("2027-02-10"), date: "2027-02-10" },
      { id: "mars-jupiter-conjunction-2027-03-31", ...sky("2027-03-31"), date: "2027-03-31" },
      { id: "saturn-opposition-2027-10-18", ...night("2027-10-17"), date: "2027-10-17" },
    ]);
  });

  test.each([
    ["taipei", "jupiter", "jupiter-opposition-2027-02-11"],
    ["taipei", "mars", "mars-opposition-2027-02-19"],
    ["taipei", "saturn", "saturn-opposition-2027-10-18"],
    // 倫敦在 10 月 17 日晚上看
    ["london", "saturn", "saturn-opposition-2027-10-18"],
    // 仰角低，天黑近 6 小時中只有約 1.6 小時看得到
    ["london", "mars", "mars-opposition-2033-06-28"],
  ] as const)("opposition_period_is_when_planet_is_visible %s %s %s", (cityId, planet, id) => {
    const city = resolveCity(cityId);
    const day = Date.parse(id.slice(-10));
    const event = getUpcomingEvents(new Date(day - 24 * HOUR), city, {
      until: new Date(day + 24 * HOUR),
    }).find((item) => item.id === id)!;
    const night = getSinglePlanetNight(planet, event.time, city);

    expect(night.isVisible).toBe(true);
    expect(night).toMatchObject({ start: event.begin, end: event.end });
  });

  test("conjunction_is_listed_until_its_twilight_ends", () => {
    // 金星與火星在台北 2027-11-25 08:39 最接近，傍晚才看得到
    const getFirst = (time: string) =>
      getUpcomingEvents(new Date(time), taipei, { count: 1 })[0].id;

    expect(getFirst("2027-11-25T12:00:00+08:00")).toBe("venus-mars-conjunction-2027-11-25");
    expect(getFirst("2027-11-25T17:50:00+08:00")).toBe("venus-mars-conjunction-2027-11-25");
    expect(getFirst("2027-11-25T18:10:00+08:00")).not.toBe("venus-mars-conjunction-2027-11-25");
  });

  test("full_moon_links_to_its_date", () => {
    const getFullMoonPaths = (from: string, cityId: string) =>
      getUpcomingEvents(new Date(from), resolveCity(cityId), { count: 5 })
        .filter((event) => event.type === "fullMoon")
        .map((event) => event.path);

    expect(getFullMoonPaths("2027-02-01T00:00:00Z", "taipei")[0]).toBe("/moon?date=2027-02-21");
    // 滿月在世界時 2028-12-31 16:48，台北已是 2029 年 1 月 1 日，倫敦還是 12 月
    expect(getFullMoonPaths("2028-12-20T00:00:00Z", "taipei")[0]).toBe("/moon?date=2029-01-01");
    expect(getFullMoonPaths("2028-12-20T00:00:00Z", "london")[0]).toBe("/moon?date=2028-12-31");
  });

  test("daytime_full_moon_is_listed_until_next_dawn", () => {
    // 台北 2027-02-21 07:24 滿月，太陽已升起；當天晚上才看得到
    const [fullMoon] = getUpcomingEvents(new Date("2027-02-21T12:00:00+08:00"), taipei, {
      count: 1,
    });

    expect(fullMoon.id).toBe("full-moon-2027-02-20");
    expect(fullMoon.begin > fullMoon.time).toBe(true);
    expect(getLocalDate(fullMoon.begin, taipei.timeZone)).toBe("2027-02-21");
    expect(getLocalDate(fullMoon.end, taipei.timeZone)).toBe("2027-02-22");
    expect(getUpcomingEvents(fullMoon.end, taipei, { count: 1 })[0].id).not.toBe(fullMoon.id);
  });

  test("count_matches_until", () => {
    const from = new Date("2027-01-01T00:00:00Z");
    const year = getUpcomingEvents(from, taipei, { until: new Date("2028-01-01T00:00:00Z") });

    // 任何筆數都不能因為提早結束而漏掉
    for (let count = 1; count <= year.length; count++) {
      expect(getUpcomingEvents(from, taipei, { count })).toEqual(year.slice(0, count));
    }
  });

  test("ongoing_event_is_still_listed", () => {
    const [first] = getUpcomingEvents(new Date("2027-01-01T00:00:00Z"), taipei, { count: 1 });
    const during = new Date((first.begin.getTime() + first.end.getTime()) / 2);

    expect(getUpcomingEvents(during, taipei, { count: 1 })[0].id).toBe(first.id);
    expect(getUpcomingEvents(first.end, taipei, { count: 1 })[0].id).not.toBe(first.id);
  });

  test("event_ids_are_stable", () => {
    const until = new Date("2028-01-01T00:00:00Z");
    const getKeys = (from: string) =>
      getUpcomingEvents(new Date(from), taipei, { until })
        .filter((event) => event.begin.getTime() > Date.parse("2027-03-01T00:00:00Z") + HOUR)
        .map((event) => [event.id, "year" in event ? event.year : null]);

    expect(getKeys("2027-02-17T05:00:00Z")).toEqual(getKeys("2026-12-28T00:00:00Z"));
  });

  test("close_approaches_join_the_events", () => {
    const events = getUpcomingEvents(new Date("2027-03-01T00:00:00+08:00"), taipei, {
      until: new Date("2027-03-31T00:00:00+08:00"),
    }).filter(({ type }) => type === "moonApproach");
    // 3 月 5 日清晨的金星與 3 月 19 日的木星；3 月 10 日的土星與 3 月 19 日的火星太遠
    expect(events.map(({ id, path }) => [id, path])).toEqual([
      ["moon-venus-2027-03-04", "/moon?date=2027-03-04"],
      ["moon-jupiter-2027-03-19", "/moon?date=2027-03-19"],
    ]);

    const year = getYearEvents(2027, taipei).filter(({ type }) => type === "moonApproach");
    expect(year).toHaveLength(7);
    expect(year.map(({ date }) => date).slice(0, 3)).toEqual([
      "2027-01-24",
      "2027-03-05",
      "2027-03-19",
    ]);
    // 首頁、行事曆與整年天象是同一批
    const until = new Date("2028-01-01T00:00:00+08:00");
    const upcoming = getUpcomingEvents(new Date("2027-01-01T00:00:00+08:00"), taipei, { until });
    expect(upcoming.filter(({ type }) => type === "moonApproach").map(({ id }) => id)).toEqual(
      year.map(({ id }) => id),
    );
  });
});
