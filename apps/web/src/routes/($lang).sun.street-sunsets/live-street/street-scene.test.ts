import { expect, test } from "vite-plus/test";

import { getStreetSunsets, STREETS } from "@/lib/astronomy/street-sunsets";
import { getDaySun } from "@/lib/live-sky/sun-light";

import { getOffset, getStreet, getStreetDays, getSunState } from "./street-scene";

const MINUTE = 60_000;
const events = getStreetSunsets(2027);

test("sun_is_in_the_middle_of_the_street_on_the_three_days", () => {
  for (const event of events) {
    const street = getStreet(event.street);
    const days = getStreetDays(event);
    expect(days.map(({ kind }) => kind)).toEqual(["before", "first", "second", "third", "after"]);
    for (const { kind, time } of days.slice(1, 4)) {
      const sun = getDaySun(time, street);
      expect(Math.abs(getOffset(sun, street)), `${event.street} ${kind}`).toBeLessThan(0.1);
      expect(sun.altitude).toBeGreaterThan(0.5);
      expect(sun.altitude).toBeLessThan(6);
      expect(getSunState(sun, street)).toBe("middle");
    }
  }
});

test("sun_is_off_to_one_side_ten_days_earlier_and_later", () => {
  for (const event of events) {
    const street = getStreet(event.street);
    const [before, , second, , after] = getStreetDays(event);
    const level = getDaySun(second.time, street).altitude;
    const offsets = [before, after].map(({ time }) => {
      const sun = getDaySun(time, street);
      // 時刻取到分，太陽半分鐘下降約 0.1 度
      expect(Math.abs(sun.altitude - level), event.street).toBeLessThan(0.15);
      return getOffset(sun, street);
    });
    // 上半年由左往右，下半年由右往左
    const isSpring = second.date < "2027-06-21";
    expect(Math.sign(offsets[0]), event.street).toBe(isSpring ? -1 : 1);
    expect(Math.sign(offsets[1]), event.street).toBe(isSpring ? 1 : -1);
    expect(Math.min(...offsets.map(Math.abs)), event.street).toBeGreaterThan(1);
  }
});

test("state_follows_the_setting_sun", () => {
  const event = events.find(({ street }) => street === "zhongxiao")!;
  const street = getStreet("zhongxiao");
  const { time } = getStreetDays(event)[2];
  const getState = (minutes: number) =>
    getSunState(getDaySun(time + minutes * MINUTE, street), street);
  expect(getState(-25)).toBe("left");
  expect(getState(0)).toBe("middle");
  expect(getState(8)).toBe("right");
  expect(getState(30)).toBe("set");
  expect(STREETS).toHaveLength(8);
});
