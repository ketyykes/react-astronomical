import { Body, Equator, HourAngle, Observer } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { resolveCity } from "@/lib/cities";

import horizons from "./telescope-view-horizons.json";
import { getJupiterMoons, getTelescopeView, type MoonState } from "./telescope-view.server";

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

test("moon_is_eclipsed_before_it_goes_behind_jupiter", () => {
  // 衝以前影子在西側，衝以後在東側；木衛四進出影子時離木星較遠
  const states = new Set(
    Array.from(
      { length: 24 * 40 },
      (_, hour) =>
        getJupiterMoons(new Date(Date.UTC(2027, 3, 20, hour))).find(({ id }) => id === "ganymede")!
          .state,
    ),
  );
  expect(states).toEqual(new Set(["clear", "transit", "hidden", "eclipsed"]));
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
  // 傍晚在西邊的金星，太陽在下方；清晨在東邊的也是
  const morning = getTelescopeView("venus", new Date("2027-01-15T22:00:00Z"), TAIPEI);
  expect(getDifference(morning.sunAngle, 180)).toBeLessThan(75);
  const evening = getTelescopeView("venus", new Date("2028-02-15T10:40:00Z"), TAIPEI);
  expect(getDifference(evening.sunAngle, 180)).toBeLessThan(75);
});
