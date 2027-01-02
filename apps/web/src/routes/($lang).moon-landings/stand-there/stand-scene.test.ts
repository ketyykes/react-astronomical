import { Body, GeoVector, Illumination, RotationAxis } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { MOON_LANDINGS } from "@/lib/landings/landings.server";
import { getFocal, projectLook, turnCamera } from "@/lib/live-surface/camera";
import { getDirection } from "@/lib/live-surface/view";

import { getLunarDay } from "./lunar-day.server";
import {
  blendCameras,
  getBrightSide,
  getGroundLight,
  getNearCamera,
  getShownSun,
  getStandView,
  getTime,
  getWideCamera,
  LUNAR_DAY_DAYS,
} from "./stand-scene";

const DEGREE = Math.PI / 180;
const DAY = getLunarDay(new Date("2027-01-02T00:00:00Z"));
const getSite = (id: string) => MOON_LANDINGS.find((site) => site.id === id)!;
const STEPS = Array.from({ length: 119 }, (_, index) => index / 4);
const length = (vector: number[]) => Math.hypot(...vector);
const getAngle = (a: number[], b: number[]) =>
  Math.acos(
    Math.min(1, a.reduce((sum, value, axis) => sum + value * b[axis], 0) / length(a) / length(b)),
  ) / DEGREE;

test("directions_match_astronomy_engine", () => {
  const site = getSite("apollo-11");
  for (const days of STEPS) {
    const view = getStandView(DAY, site, days);
    const time = getTime(DAY, days);
    // 從月面看地球的方向，和由地球看月球相反；站在月面上最多差 0.27 度
    const moon = GeoVector(Body.Moon, time, false);
    expect(getAngle(view.position, [moon.x, moon.y, moon.z]), `${days}`).toBeLessThan(0.4);
    const sun = GeoVector(Body.Sun, time, false);
    expect(getAngle(view.toSun, [sun.x, sun.y, sun.z]), `${days}`).toBeLessThan(0.3);
    // 地球與月球的圓缺互補
    const { phase_fraction: moonLit } = Illumination(Body.Moon, time);
    expect(Math.abs(view.lit - (1 - moonLit)), `${days}`).toBeLessThan(0.01);
    // 當地的北方大致就是月球北極的方向，東、北、上互相垂直
    const [east, north, up] = view.basis;
    const pole = RotationAxis(Body.Moon, time).north;
    expect(getAngle(north, [pole.x, pole.y, pole.z])).toBeLessThan(1);
    for (const [a, b] of [
      [east, north],
      [north, up],
      [up, east],
    ]) {
      expect(Math.abs(getAngle(a, b) - 90)).toBeLessThan(1e-4);
    }
  }
  // 由當地的方位與高度，也要得到同一個方向
  const view = getStandView(DAY, site, 5.3);
  const [a, h] = [view.earth.azimuth * DEGREE, view.earth.altitude * DEGREE];
  const local = [Math.cos(h) * Math.sin(a), Math.cos(h) * Math.cos(a), Math.sin(h)];
  const direction = [0, 1, 2].map((axis) =>
    view.basis.reduce((sum, vector, index) => sum + vector[axis] * local[index], 0),
  );
  expect(
    getAngle(
      direction,
      view.position.map((value) => -value),
    ),
  ).toBeLessThan(1e-4);
  expect(length(view.position)).toBeGreaterThan(55);
  expect(length(view.position)).toBeLessThan(64.5);
});

test("earth_stays_almost_still_while_the_sun_rises_and_sets", () => {
  for (const site of MOON_LANDINGS) {
    const views = STEPS.map((days) => getStandView(DAY, site, days));
    const altitudes = views.map(({ earth }) => earth.altitude);
    expect(Math.max(...altitudes) - Math.min(...altitudes), site.id).toBeLessThan(20);
    const sun = views.map((view) => view.sun.altitude);
    expect(Math.max(...sun), site.id).toBeGreaterThan(0);
    expect(Math.min(...sun), site.id).toBeLessThan(0);
    // 背面永遠看不到地球，正面一直看得到；南極附近的地球會在地平線上下
    const isFar = Math.abs(site.longitude) > 90;
    if (site.id === "athena") expect(Math.min(...altitudes)).toBeLessThan(0);
    else for (const altitude of altitudes) expect(altitude > 0, site.id).toBe(!isFar);
  }
  const far = MOON_LANDINGS.filter(({ longitude }) => Math.abs(longitude) > 90);
  expect(far.map(({ id }) => id)).toEqual(["change-4", "change-6"]);
});

test("one_lunar_day_returns_to_the_same_light", () => {
  const site = getSite("apollo-17");
  const [first, last] = [0, LUNAR_DAY_DAYS].map((days) => getStandView(DAY, site, days));
  expect(Math.abs(first.sun.altitude - last.sun.altitude)).toBeLessThan(6);
});

test("wide_camera_shows_the_ground_and_the_earth_together", () => {
  for (const site of MOON_LANDINGS) {
    for (const days of STEPS) {
      const view = getStandView(DAY, site, days);
      const { altitude, azimuth, field } = getWideCamera(site);
      const focal = getFocal(field, 2);
      // 地平線在畫面裡，沒有被上下淡出的部分蓋掉
      const horizon = -focal * Math.tan(altitude * DEGREE);
      expect(horizon, site.id).toBeGreaterThan(-0.88);
      expect(horizon, site.id).toBeLessThan(0);
      if (Math.abs(site.longitude) > 90 || field === 60) continue;
      const earth = projectLook(view.earth, { altitude, azimuth, field }, 0, 2)!;
      const label = `${site.id} ${days}`;
      expect(1 - earth.y, label).toBeLessThan(0.92);
      // 手機的畫面比高度稍窄
      expect(Math.abs(earth.x), label).toBeLessThan(0.8);
    }
  }
});

test("bright_side_of_the_earth_faces_the_sun", () => {
  const site = getSite("blue-ghost-1");
  for (const days of STEPS) {
    const view = getStandView(DAY, site, days);
    // 由地球往太陽走一小段，在畫面上就是亮側的方向
    const near = { ...view.earth, field: 20 };
    const step = [0, 1, 2].map(
      (axis) => getDirection(view.earth)[axis] + 0.01 * getDirection(view.sun)[axis],
    );
    const spot = projectLook(
      {
        azimuth: Math.atan2(step[0], step[1]) / DEGREE,
        altitude: Math.asin(step[2] / length(step)) / DEGREE,
      },
      near,
      0,
      0.2,
    )!;
    const angle = Math.atan2(spot.x, 0.1 - spot.y) / DEGREE;
    const off = ((getBrightSide(view) - angle + 540) % 360) - 180;
    expect(Math.abs(off), `${days}`).toBeLessThan(0.5);
  }
});

test("pulling_back_keeps_the_earth_in_view_for_a_while", () => {
  const view = getStandView(DAY, getSite("apollo-11"), 0);
  const [near, wide] = [getNearCamera(view), getWideCamera(getSite("apollo-11"))];
  for (let step = 0; step <= 100; step += 1) {
    const camera = blendCameras(near, wide, step / 100);
    const focal = getFocal(camera.field, 2);
    const earth = focal * Math.tan((view.earth.altitude - camera.altitude) * DEGREE);
    expect(Math.abs(earth), `${step}`).toBeLessThan(0.95);
  }
  expect(blendCameras(near, wide, 0).altitude).toBeCloseTo(near.altitude);
  expect(blendCameras(near, wide, 1).field).toBeCloseTo(wide.field);
});

test("ground_is_lit_by_the_sun_then_by_the_earth", () => {
  const site = getSite("apollo-11");
  let previous = getGroundLight(getStandView(DAY, site, 0));
  let hasDay = false;
  let hasNight = false;
  for (let days = 0; days < LUNAR_DAY_DAYS; days += 0.02) {
    const view = getStandView(DAY, site, days);
    const light = getGroundLight(view);
    const isDay = view.sun.altitude > 2;
    if (isDay) expect(light.from).toEqual(view.sun);
    if (view.sun.altitude < -1) expect(light.from).toEqual(view.earth);
    // 換光源時已經幾乎全暗，畫面不會跳
    if (light.radius !== previous.radius) {
      expect(light.exposure + previous.exposure).toBeLessThan(0.3);
    }
    hasDay ||= isDay;
    hasNight ||= view.sun.altitude < -6;
    previous = light;
  }
  expect([hasDay, hasNight]).toEqual([true, true]);
  // 背面的夜晚沒有光
  const dark = STEPS.map((days) => getStandView(DAY, getSite("change-4"), days)).find(
    ({ sun }) => sun.altitude < -10,
  )!;
  expect(getGroundLight(dark).exposure).toBeLessThan(0.03);
});

test("earth_covers_the_sun_during_a_lunar_eclipse", () => {
  const site = getSite("apollo-17");
  // 2028 年 12 月 31 日的月全食；前一天太陽完整露出
  const day = getLunarDay(new Date("2028-12-30T16:52:00Z"));
  expect(getShownSun(getStandView(day, site, 0))).toBe(1);
  const view = getStandView(day, site, 1);
  expect(getShownSun(view)).toBe(0);
  const { color, exposure } = getGroundLight(view);
  expect(color[0]).toBeGreaterThan(3 * color[2]);
  expect(exposure).toBeLessThan(0.4);
});

test("near_camera_can_look_straight_up", () => {
  const site = getSite("surveyor-6");
  for (const days of STEPS) {
    const view = getStandView(DAY, site, days);
    const camera = turnCamera(getNearCamera(view), 0, 0);
    expect(camera.altitude).toBeCloseTo(view.earth.altitude);
  }
});
