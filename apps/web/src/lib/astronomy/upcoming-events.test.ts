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
    expect(events[1]).toMatchObject({ type: "fullMoon", path: "/moon" });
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
