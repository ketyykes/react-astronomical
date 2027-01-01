import { Body, Equator, Horizon, HourAngle, Observer } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { resolveCity } from "@/lib/cities";

import horizons from "./telescope-view-horizons.json";
import {
  getJupiterMoons,
  getSkyPosition,
  getTelescopeView,
  type MoonState,
} from "./telescope-view.server";

const DEGREE = Math.PI / 180;
const JUPITER_FLATTENING = 0.06487;
const SATURN_FLATTENING = 0.09796;
const TAIPEI = resolveCity("taipei");

const getDifference = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

test("jupiter_moons_match_horizons", () => {
  // 對照值不考慮木星的扁平與影子的邊緣，因此靠近邊緣的狀態不比對
  const states: Record<string, MoonState> = {
    "*": "clear",
    t: "transit",
    O: "hidden",
    U: "hidden",
  };
  let compared = 0;
  for (const [id, rows] of Object.entries(horizons.moons)) {
    for (const [time, east, north, code] of rows as [string, number, number, string][]) {
      const moon = getJupiterMoons(new Date(time)).find((item) => item.id === id)!;
      // 木星的視半徑約 22.5 角秒，差不到半徑的 7%
      expect(Math.abs(moon.east - east), `${id} ${time}`).toBeLessThan(1.5);
      expect(Math.abs(moon.north - north), `${id} ${time}`).toBeLessThan(1.5);
      const distance = Math.hypot(east, north);
      if (Math.abs(distance - 22.5) < 22.5 * JUPITER_FLATTENING + 1 || !states[code]) continue;
      expect(moon.state, `${id} ${time}`).toBe(states[code]);
      compared += 1;
    }
  }
  expect(compared).toBeGreaterThan(70);
});

test("moon_in_the_shadow_is_eclipsed", () => {
  // Horizons 在這個時刻把木衛一標為 u（在影子裡、沒被木星擋住）
  const getState = (time: string) =>
    getJupiterMoons(new Date(time)).find(({ id }) => id === "io")!.state;
  expect(getState("2027-12-21T05:52:00Z")).toBe("eclipsed");
  // 半圈以後在向陽的那一側，沒有影子
  expect(getState("2027-12-22T03:06:00Z")).not.toBe("eclipsed");
});

test("positions_and_brightness_match_horizons", () => {
  for (const id of ["mercury", "venus", "jupiter", "saturn", "uranus", "neptune"] as const) {
    for (const [time, ra, dec, magnitude] of horizons.positions[id] as [
      string,
      number,
      number,
      number,
    ][]) {
      const position = getSkyPosition(id, new Date(time));
      // 小於 0.02 度
      expect(getDifference(position.rightAscension, ra), `${id} ${time}`).toBeLessThan(0.02);
      expect(Math.abs(position.declination - dec), `${id} ${time}`).toBeLessThan(0.02);
      const view = getTelescopeView(id, new Date(time), TAIPEI);
      expect(Math.abs(view.magnitude - magnitude), `${id} ${time}`).toBeLessThan(0.25);
    }
  }
});

test("disc_matches_horizons", () => {
  for (const [time, diameter] of horizons.jupiter as [string, number, number][]) {
    expect(getTelescopeView("jupiter", new Date(time), TAIPEI).diameter).toBeCloseTo(diameter, 1);
  }
  for (const id of ["venus", "mercury"] as const) {
    for (const [time, percent, diameter] of horizons[id] as [string, number, number][]) {
      const view = getTelescopeView(id, new Date(time), TAIPEI);
      expect(Math.abs(view.illumination * 100 - percent), `${id} ${time}`).toBeLessThan(0.3);
      expect(Math.abs(view.diameter - diameter), `${id} ${time}`).toBeLessThan(0.05);
    }
  }
});

test("saturn_ring_tilt_matches_horizons", () => {
  for (const [time, diameter, latitude] of horizons.saturn as [string, number, number][]) {
    const view = getTelescopeView("saturn", new Date(time), TAIPEI);
    // Horizons 的緯度以扁球表面的法線為準，換算成與環面的夾角
    const tilt = Math.atan(Math.tan(latitude * DEGREE) * (1 - SATURN_FLATTENING) ** 2) / DEGREE;
    expect(Math.abs(view.axisTilt - tilt), time).toBeLessThan(0.1);
    expect(Math.abs(view.diameter - diameter), time).toBeLessThan(0.05);
  }
});

test("view_is_drawn_as_seen_from_the_city", () => {
  // 天北極方向在畫面上的角度，加上 Horizons 的北極位置角（由北往東，畫面上是逆時針）
  for (const [time, , , northPole] of horizons.saturn as [string, number, number, number][]) {
    for (const id of ["taipei", "sydney", "london"] as const) {
      const view = getTelescopeView("saturn", new Date(time), resolveCity(id));
      expect(
        getDifference(view.axisAngle, view.celestialNorthAngle - northPole),
        `${id} ${time}`,
      ).toBeLessThan(0.3);
    }
  }
});

test("celestial_north_matches_the_parallactic_angle", () => {
  // 視差角 q：tan q = sin H / (tan 緯度 cos 赤緯 − sin 赤緯 cos H)；西邊的天體天北極偏右
  for (const city of [TAIPEI, resolveCity("sydney")]) {
    for (const hour of [10, 14, 18]) {
      const time = new Date(Date.UTC(2027, 1, 11, hour));
      const { celestialNorthAngle } = getTelescopeView("jupiter", time, city);
      const observer = new Observer(city.latitude, city.longitude, 0);
      const h = HourAngle(Body.Jupiter, time, observer) * 15 * DEGREE;
      const d = Equator(Body.Jupiter, time, observer, true, true).dec * DEGREE;
      const parallactic =
        Math.atan2(
          Math.sin(h),
          Math.tan(city.latitude * DEGREE) * Math.cos(d) - Math.sin(d) * Math.cos(h),
        ) / DEGREE;
      expect(getDifference(celestialNorthAngle, parallactic), `${city.id} ${hour}`).toBeLessThan(
        0.3,
      );
    }
  }
});

test("bright_side_faces_the_sun", () => {
  // 由兩者的方位與仰角另外算出太陽在行星的哪一邊，從正上方順時針
  const getHorizon = (body: Body, time: Date, observer: Observer) => {
    const { ra, dec } = Equator(body, time, observer, true, true);
    return Horizon(time, observer, ra, dec);
  };
  for (const id of ["taipei", "sydney", "london"] as const) {
    const city = resolveCity(id);
    const observer = new Observer(city.latitude, city.longitude, 0);
    for (const iso of ["2027-01-15T22:00:00Z", "2028-02-15T10:40:00Z", "2028-02-15T18:00:00Z"]) {
      const time = new Date(iso);
      const venus = getHorizon(Body.Venus, time, observer);
      const sun = getHorizon(Body.Sun, time, observer);
      const turn = (sun.azimuth - venus.azimuth) * DEGREE;
      const [from, to] = [venus.altitude * DEGREE, sun.altitude * DEGREE];
      const angle =
        Math.atan2(
          Math.sin(turn) * Math.cos(to),
          Math.cos(from) * Math.sin(to) - Math.sin(from) * Math.cos(to) * Math.cos(turn),
        ) / DEGREE;
      const { sunAngle } = getTelescopeView("venus", time, city);
      expect(getDifference(sunAngle, angle), `${id} ${iso}`).toBeLessThan(1);
    }
  }
});

test("facing_longitude_matches_horizons", () => {
  // JPL Horizons（地心、ObsSub-LON，換成東經）：https://ssd.jpl.nasa.gov/horizons/
  const expected = {
    mercury: [360 - 297.189795, 360 - 52.317733, 360 - 108.32666],
    venus: [100.10714, 177.707251, 292.985117],
    jupiter: [360 - 240.778602, 360 - 161.709707, 360 - 96.250079],
    saturn: [360 - 27.51959, 360 - 185.418254, 360 - 189.466017],
  };
  const times = ["2027-01-01T12:00Z", "2027-06-15T00:00Z", "2028-10-20T18:00Z"];
  for (const [id, longitudes] of Object.entries(expected)) {
    for (const [index, time] of times.entries()) {
      const view = getTelescopeView(id as keyof typeof expected, new Date(time), TAIPEI);
      expect(getDifference(view.facingLongitude, longitudes[index]), `${id} ${time}`).toBeLessThan(
        0.5,
      );
    }
  }
});
