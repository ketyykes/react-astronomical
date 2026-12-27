import { expect, test } from "vite-plus/test";

import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

import { getUpcomingPlanetEvents } from "./upcoming-planet-events.server";

const TAIPEI = resolveCity("taipei");

function getEvents(now: string, city = TAIPEI) {
  return getUpcomingPlanetEvents(new Date(`${now}+08:00`), city);
}

function getNames(now: string) {
  return getEvents(now).map((event) => {
    const planets = event.type === "conjunction" ? event.planets.join("-") : event.planet;
    return `${event.type} ${planets} ${getLocalDate(event.date, TAIPEI.timeZone)}`;
  });
}

test("ongoing_planet_event_stays_until_sunrise", () => {
  // 金土相合：最接近的時刻是 03:00，清晨 04:50 左右才看得到
  const conjunction = "conjunction venus-saturn 2027-05-08";
  expect(getNames("2027-05-08T04:00")[0]).toBe(conjunction);
  expect(getNames("2027-05-08T12:00")).not.toContain(conjunction);

  // 木星衝：觀賞夜到隔天日出才結束
  const opposition = "opposition jupiter 2027-02-11";
  expect(getNames("2027-02-12T02:00")[0]).toBe(opposition);
  expect(getNames("2027-02-12T12:00")).not.toContain(opposition);
});

test("planet_events_cover_twelve_months_in_order", () => {
  for (const id of ["taipei", "london", "sydney"]) {
    const events = getEvents("2027-06-21T12:00", resolveCity(id));
    const dates = events.map(({ date }) => date.getTime());

    expect(dates).toEqual([...dates].sort((a, b) => a - b));
    expect(events.at(-1)!.time.getTime()).toBeGreaterThan(Date.parse("2028-05-01"));
    expect(events.at(-1)!.time.getTime()).toBeLessThanOrEqual(Date.parse("2028-06-21T12:00+08:00"));
  }
});
