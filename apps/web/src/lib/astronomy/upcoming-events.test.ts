import { describe, expect, test } from "vite-plus/test";

import { getUpcomingEvents } from "@/lib/astronomy/upcoming-events.server";
import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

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
    expect(events[1]).toMatchObject({ type: "fullMoon", path: "/moon?month=2027-01" });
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
    // 衝在台北 2 月 19 日 23:44，落在當夜的天黑到天亮之間
    expect(getLocalDate(opposition.begin, taipei.timeZone)).toBe("2027-02-19");
    expect(getLocalDate(opposition.end, taipei.timeZone)).toBe("2027-02-20");
    expect(opposition.end.getTime() - opposition.begin.getTime()).toBeGreaterThan(10 * HOUR);

    // 衝的時刻已過、當夜還沒結束時仍要列出
    const [ongoing] = getUpcomingEvents(new Date(opposition.time.getTime() + HOUR), taipei, {
      count: 1,
    });
    expect(ongoing.id).toBe(opposition.id);
  });

  test("full_moon_links_to_its_month", () => {
    const getFullMoonPaths = (from: string, cityId: string) =>
      getUpcomingEvents(new Date(from), resolveCity(cityId), { count: 5 })
        .filter((event) => event.type === "fullMoon")
        .map((event) => event.path);

    expect(getFullMoonPaths("2027-02-01T00:00:00Z", "taipei")[0]).toBe("/moon?month=2027-02");
    // 滿月在世界時 2028-12-31 16:48，台北已是 2029 年 1 月 1 日，倫敦還是 12 月
    expect(getFullMoonPaths("2028-12-20T00:00:00Z", "taipei")[0]).toBe("/moon?month=2029-01");
    expect(getFullMoonPaths("2028-12-20T00:00:00Z", "london")[0]).toBe("/moon?month=2028-12");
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

    expect(getUpcomingEvents(from, taipei, { count: 12 })).toMatchObject(
      year.slice(0, 12).map(({ type, id, path }) => ({ type, id, path })),
    );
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
});
