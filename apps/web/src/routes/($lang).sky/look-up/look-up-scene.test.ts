import { expect, test } from "vite-plus/test";

import { getBodyPosition } from "@/lib/astronomy/sky-frame";
import { SKY_SIDES } from "@/lib/astronomy/sky-view";
import { CITIES } from "@/lib/cities";
import { FOCAL } from "@/lib/live-sky/night-scene";
import { placeDirection } from "@/lib/live-sky/view-direction";

import { getSkyPage } from "../sky-page.server";
import { getBearings, getSideView, getStartView, getStillSky } from "./look-up-scene";

const open = (search: string) =>
  getSkyPage(new Date("2027-01-02T12:00:00Z"), new URLSearchParams(search));

test("looks_at_the_brightest_thing_at_night", () => {
  for (const { id } of CITIES) {
    const { view, startView } = open(`city=${id}&date=2027-01-01&time=22:00`);
    const point = placeDirection(startView, view.brightest[0], FOCAL)!;
    // 左右在正中央，高低也在畫面裡
    expect(Math.abs(point.x), id).toBeLessThan(1);
    expect(Math.abs(point.y), id).toBeLessThan(30);
  }
});

test("looks_at_the_sun_while_it_is_still_light", () => {
  for (const time of ["08:00", "12:00", "16:30"]) {
    const { frame, time: moment, startView } = open(`date=2027-06-21&time=${time}`);
    const sun = getBodyPosition(frame, "sun", moment);
    const point = placeDirection(startView, sun, FOCAL)!;
    expect(Math.hypot(point.x, point.y), time).toBeLessThan(30);
  }
});

test("faces_the_equator_when_nothing_stands_out", () => {
  const { frame, time } = open("city=sydney&date=2027-01-01&time=23:00");
  expect(getStartView({ light: "night", brightest: [] }, frame, time).azimuth).toBe(0);
});

test("every_side_shows_its_own_mark", () => {
  const before = { azimuth: 123, altitude: 40 };
  const marks = { n: 0, e: 90, s: 180, w: 270, overhead: null };
  for (const side of SKY_SIDES) {
    const view = getSideView(side, before);
    const mark = getBearings(view).find(({ azimuth }) => azimuth === marks[side])!;
    expect(Math.abs(mark.x), side).toBeLessThan(1);
    expect(Math.abs(mark.y), side).toBeLessThan(48);
  }
  // 看頭頂時不轉身
  expect(getSideView("overhead", before).azimuth).toBe(123);
});

test("still_sky_gets_brighter_towards_noon", () => {
  const colors = [-40, -16, -10, -6, -3, 0, 10, 20, 70].map((altitude) => {
    const [red, green, blue] = getStillSky(altitude).match(/\d+/g)!.map(Number);
    return red + green + blue;
  });
  expect(colors).toEqual([...colors].sort((a, b) => a - b));
  expect(getStillSky(-40)).toBe(getStillSky(-16));
  expect(getStillSky(70)).toBe(getStillSky(20));
});
