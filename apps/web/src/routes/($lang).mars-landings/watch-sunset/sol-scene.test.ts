import { Body, GeoVector, HelioVector, Vector } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { MARS_LANDINGS } from "@/lib/landings/landings.server";
import { getFacingPoint, getSubsolarPoint } from "@/lib/landings/subsolar.server";
import { projectLook } from "@/lib/live-surface/camera";
import { getLocalAxes, getLook, toVector } from "@/lib/live-surface/site";

import {
  getOpening,
  getSolCamera,
  getSolView,
  getSunRadius,
  getSunTimes,
  getTime,
  SOL,
  type SunTimes,
} from "./sol-scene";
import { getSol } from "./sol.server";

const NOW = new Date("2027-01-02T19:00:00Z");
const DAY = getSol(NOW);
const HOURS = Array.from({ length: 49 }, (_, index) => index / 2);
const getSite = (id: string) => MARS_LANDINGS.find((site) => site.id === id)!;
const getTurned = (from: number, to: number) => Math.abs(((to - from + 540) % 360) - 180);

test("directions_match_astronomy_engine", () => {
  for (const site of MARS_LANDINGS) {
    for (const hour of [0, 7, 13, 18.5, 24]) {
      const date = getTime(DAY, site, hour);
      const view = getSolView(DAY, site, hour);
      const mars = HelioVector(Body.Mars, date);
      const earth = HelioVector(Body.Earth, date);
      const toEarth = new Vector(earth.x - mars.x, earth.y - mars.y, earth.z - mars.z, mars.t);
      const points = {
        sun: getSubsolarPoint("mars", date),
        earth: getFacingPoint("mars", toEarth, date),
      };
      for (const [id, { latitude, longitude }] of Object.entries(points)) {
        const look = getLook(toVector(latitude, longitude), getLocalAxes(site));
        const shown = view[id as keyof typeof points];
        expect(Math.abs(shown.altitude - look.altitude), `${site.id} ${hour} ${id}`).toBeLessThan(
          0.05,
        );
        const gap = getTurned(shown.azimuth, look.azimuth) * Math.cos(look.altitude / 57.3);
        expect(gap, `${site.id} ${hour} ${id}`).toBeLessThan(0.05);
      }
    }
  }
  // 從地球看火星的反方向，就是從火星看地球
  const { x, y, z } = GeoVector(Body.Mars, NOW, false);
  const length = Math.hypot(x, y, z);
  const middle = DAY.earth[0].map((value, axis) => (value + DAY.earth[1][axis]) / 2);
  for (const [axis, value] of [-x, -y, -z].entries()) {
    expect(middle[axis]).toBeCloseTo(value / length, 2);
  }
});

test("day_contains_now_and_noon_is_the_highest_sun", () => {
  for (const site of MARS_LANDINGS) {
    const [start, end] = [0, 24].map((hour) => getTime(DAY, site, hour).getTime());
    expect(end - start).toBeCloseTo(SOL, -2);
    expect(start).toBeLessThanOrEqual(NOW.getTime());
    expect(end).toBeGreaterThanOrEqual(NOW.getTime());
    const altitudes = HOURS.map((hour) => getSolView(DAY, site, hour).sun.altitude);
    expect(HOURS[altitudes.indexOf(Math.max(...altitudes))], site.id).toBe(12);
  }
});

test("sun_touches_the_horizon_at_sunrise_and_sunset", () => {
  for (const site of MARS_LANDINGS) {
    const { rise, set } = getSunTimes(DAY, site);
    for (const hour of [rise!, set!]) {
      const { altitude } = getSolView(DAY, site, hour).sun;
      expect(Math.abs(altitude + getSunRadius(DAY)), site.id).toBeLessThan(0.15);
    }
    expect(getSolView(DAY, site, rise!).sun.azimuth).toBeLessThan(180);
    expect(getSolView(DAY, site, set!).sun.azimuth).toBeGreaterThan(180);
  }
});

test("sun_can_stay_up_or_down_all_day_near_the_pole", () => {
  const site = getSite("phoenix");
  const found = new Set<string>();
  // 一個火星年約 687 天
  for (let days = 0; days < 687; days += 15) {
    const sol = getSol(new Date(NOW.getTime() + days * 86_400_000));
    const times: SunTimes = getSunTimes(sol, site);
    const altitudes = HOURS.map((hour) => getSolView(sol, site, hour).sun.altitude);
    if (times.set !== null) {
      expect(Math.max(...altitudes)).toBeGreaterThan(-0.3);
      expect(Math.min(...altitudes)).toBeLessThan(0.1);
      found.add("both");
      continue;
    }
    found.add(times.isAlwaysUp ? "up" : "down");
    if (times.isAlwaysUp) expect(Math.min(...altitudes)).toBeGreaterThan(-0.3);
    else expect(Math.max(...altitudes)).toBeLessThan(0.1);
    // 永晝播太陽貼近地平線的半夜，整段都看得到太陽；永夜播天色最亮的中午
    for (const hour of getOpening(times)) {
      const { sun } = getSolView(sol, site, hour);
      const spot = projectLook(sun, getSolCamera(sol, site, hour), 390, 384)!;
      expect(spot.x, `${days} ${hour}`).toBeGreaterThan(0);
      expect(spot.x, `${days} ${hour}`).toBeLessThan(390);
      if (times.isAlwaysUp) expect(spot.y, `${days} ${hour}`).toBeGreaterThan(0);
      else expect(sun.altitude, `${days} ${hour}`).toBeGreaterThan(-8);
    }
  }
  expect([...found].sort()).toEqual(["both", "down", "up"]);
});

test("camera_follows_sunrise_and_sunset_without_jumping", () => {
  const [width, height] = [390, 384];
  for (const site of MARS_LANDINGS) {
    const { rise, set } = getSunTimes(DAY, site);
    for (const hour of [rise!, set!]) {
      const spot = projectLook(
        getSolView(DAY, site, hour).sun,
        getSolCamera(DAY, site, hour),
        width,
        height,
      )!;
      expect(Math.abs(spot.x - width / 2), site.id).toBeLessThan(20);
      expect(spot.y / height, site.id).toBeGreaterThan(0.55);
      expect(spot.y / height, site.id).toBeLessThan(0.8);
    }
    let previous = getSolCamera(DAY, site, 0);
    for (let hour = 0.05; hour <= 24; hour += 0.05) {
      const camera = getSolCamera(DAY, site, hour);
      expect(getTurned(previous.azimuth, camera.azimuth), `${site.id} ${hour}`).toBeLessThan(6);
      previous = camera;
    }
  }
});

test("first_play_shows_the_sunset_until_the_sky_gets_dark", () => {
  for (const site of MARS_LANDINGS) {
    const [from, to] = getOpening(getSunTimes(DAY, site));
    expect(getSolView(DAY, site, from).sun.altitude, site.id).toBeGreaterThan(1);
    // 鳳凰號靠近北極，夏天的半夜太陽也只在地平線下一點點
    expect(getSolView(DAY, site, to).sun.altitude, site.id).toBeLessThan(-3);
  }
});
