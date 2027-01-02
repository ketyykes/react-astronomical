import { expect, test } from "vite-plus/test";

import {
  createObserver,
  getAxisPoint,
  projectToGround,
  getMoment,
} from "@/lib/eclipse-map/besselian";
import { type GeoPoint, getDirection } from "@/lib/webgl/globe-view";
import { projectToScreen } from "@/lib/webgl/space-painter";

import { getTotalEclipses } from "../total-eclipses.server";
import { getMapTrack, getTrackPath, placeYears } from "./tour-map";
import {
  addTurn,
  blendPoses,
  getBand,
  getCamera,
  getHours,
  getPose,
  getShadowSpeed,
  NO_TURN,
  type Vector,
} from "./tour-scene";

const ECLIPSES = getTotalEclipses(new Date("2027-01-02T00:00:00Z"), "zh-TW");
const DEGREE = Math.PI / 180;
const getAngle = (a: Vector, b: Vector) =>
  Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) / DEGREE;
const getDistance = (a: GeoPoint, b: GeoPoint) => getAngle(getDirection(a), getDirection(b));

test("lists_the_next_ten_total_eclipses", () => {
  expect(ECLIPSES.map(({ slug }) => slug.slice(-10))).toEqual([
    "2027-08-02",
    "2028-07-22",
    "2030-11-25",
    "2033-03-30",
    "2034-03-20",
    "2035-09-02",
    "2037-07-13",
    "2038-12-26",
    "2039-12-15",
    "2041-04-30",
  ]);
  // 沒有最久地點的那一次不列，剩下的不足十次時有幾次列幾次
  const later = getTotalEclipses(new Date("2042-01-01T00:00:00Z"), "en");
  expect(later.map(({ slug }) => slug.slice(-10))).not.toContain("2043-04-09");
  expect(later.length).toBeGreaterThan(3);
  expect(getTotalEclipses(new Date("2051-01-01T00:00:00Z"), "en")).toEqual([]);
});

test("band_edges_are_the_limits_of_totality", () => {
  for (const { slug, elements } of ECLIPSES) {
    // 兩端的影子斜斜拉得很長，只查中間
    for (const { hours, left, right } of getBand(elements, 40).slice(4, -4)) {
      for (const side of [left, right]) {
        const observe = createObserver(elements, side);
        // 影子有一部分落在地球外，那一側的界線是太陽在地平線上的地方
        if (!side.isOnEarth) {
          expect(Math.abs(observe(hours).altitude), `${slug} ${hours}`).toBeLessThan(1);
          continue;
        }
        // 離影子中心最近的時候，剛好在影子的邊緣
        const reach = Math.min(
          ...Array.from({ length: 601 }, (_, index) => {
            const { separation, umbra } = observe(hours + (index - 300) / 3000);
            return separation / Math.abs(umbra);
          }),
        );
        expect(Math.abs(reach - 1), `${slug} ${hours}`).toBeLessThan(0.02);
      }
    }
  }
});

test("shadow_speed_matches_the_ground", () => {
  // 2027 年在埃及最慢，全食才會那麼久
  const [{ elements, longest }] = ECLIPSES;
  const speed = getShadowSpeed(elements, 0)!;
  expect(speed).toBeGreaterThan(2000);
  expect(speed).toBeLessThan(2800);
  // 本影直徑除以時速，就是最久的長度
  const moment = getMoment(elements, 0);
  const { zeta } = projectToGround(moment, moment.x, moment.y);
  const radius = Math.abs(createObserver(elements, longest)(0).umbra);
  const seconds = ((2 * radius * 6378.137) / speed) * 3600;
  expect(zeta).toBeGreaterThan(0.9);
  expect(Math.abs(seconds - longest.durationSeconds)).toBeLessThan(20);
  expect(getShadowSpeed(elements, getHours(ECLIPSES[0], 0))).toBeNull();
});

test("camera_follows_the_shadow_without_jumping", () => {
  for (const eclipse of ECLIPSES) {
    let previous: Vector | null = null;
    for (let step = 0; step <= 200; step += 1) {
      const hours = getHours(eclipse, step / 200);
      const pose = getPose(eclipse, hours, NO_TURN);
      for (const aspect of [0.87, 2.25]) {
        const camera = getCamera(pose, aspect);
        const shadow = getDirection(getAxisPoint(eclipse.elements, hours));
        const spot = projectToScreen(shadow, camera, aspect)!;
        // 影子一直在畫面中央一帶，不會被上下淡出的部分蓋掉
        expect(Math.abs(spot.x), `${eclipse.slug} ${step} ${aspect}`).toBeLessThan(0.9);
        expect(Math.abs(spot.y), `${eclipse.slug} ${step} ${aspect}`).toBeLessThan(0.75);
      }
      if (previous) expect(getAngle(previous, pose.target), eclipse.slug).toBeLessThan(2.5);
      previous = pose.target;
      expect(Math.abs(getAngle(pose.ahead, pose.target) - 90)).toBeLessThan(0.01);
    }
  }
});

test("flight_connects_both_ends", () => {
  for (const [index, next] of ECLIPSES.slice(1).entries()) {
    const from = getPose(ECLIPSES[index], getHours(ECLIPSES[index], 1), {
      heading: 120,
      tilt: 20,
    });
    const to = getPose(next, getHours(next, 0), NO_TURN);
    let previous = blendPoses(from, to, 0);
    expect(getAngle(previous.target, from.target)).toBeLessThan(0.01);
    expect(previous.distance).toBeCloseTo(from.distance);
    for (let step = 1; step <= 100; step += 1) {
      const pose = blendPoses(from, to, step / 100);
      expect(getAngle(previous.target, pose.target), next.slug).toBeLessThan(3);
      expect(getAngle(previous.ahead, pose.ahead), next.slug).toBeLessThan(3);
      previous = pose;
    }
    expect(getAngle(previous.target, to.target)).toBeLessThan(0.01);
    expect(getAngle(previous.sun, to.sun)).toBeLessThan(0.01);
    expect(previous.tilt).toBeCloseTo(to.tilt);
  }
});

test("turning_stops_before_it_goes_over_the_top", () => {
  const over = addTurn(NO_TURN, { heading: 0, tilt: -500 });
  const under = addTurn(NO_TURN, { heading: 400, tilt: 500 });
  const [eclipse] = ECLIPSES;
  expect(getPose(eclipse, 0, over).tilt).toBe(0);
  expect(getPose(eclipse, 0, under).tilt).toBeLessThan(70);
  // 轉動時看的地方不變
  expect(getPose(eclipse, 0, under).target).toEqual(getPose(eclipse, 0, NO_TURN).target);
});

test("map_shows_every_path_and_year", () => {
  for (const now of ["2027-01-02", "2029-01-01", "2034-01-01", "2038-01-01"]) {
    const eclipses = getTotalEclipses(new Date(now), "en");
    for (const [index, { track, yearAt }] of eclipses.entries()) {
      expect(track).not.toMatch(/NaN|null/);
      for (const other of eclipses.slice(index + 1)) {
        const isApart =
          Math.abs(other.yearAt.x - yearAt.x) >= 60 || Math.abs(other.yearAt.y - yearAt.y) >= 32;
        expect(isApart, `${now} ${other.slug}`).toBe(true);
      }
      // 年份離自己的線最近，不會認成別條
      const [own, ...others] = [eclipses[index], ...eclipses.filter((_, at) => at !== index)].map(
        ({ elements }) =>
          Math.min(
            ...getMapTrack(elements).map(({ x, y }) => Math.hypot(x - yearAt.x, y - yearAt.y)),
          ),
      );
      expect(own, `${now} ${index}`).toBeLessThan(Math.min(...others));
    }
  }
  const crossing = getTrackPath([
    { x: 700, y: 100 },
    { x: 10, y: 110 },
  ]);
  expect(crossing).toBe("M700 100L730 110M-20 100L10 110");
  expect(placeYears([])).toEqual([]);
  // 最久的地點就在全食帶上
  for (const { elements, longest } of ECLIPSES) {
    expect(getDistance(getAxisPoint(elements, 0), longest)).toBeLessThan(3);
  }
});
