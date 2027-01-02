import { expect, test } from "vite-plus/test";

import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";
import { getNextPeak } from "@/lib/astronomy/meteor-showers.server";
import { projectToScreen } from "@/lib/webgl/space-painter";

import { STREAM_IDS, STREAM_ORBITS, STREAM_SHOWERS } from "./stream-orbits";
import {
  getCamera,
  getCrossing,
  getEarth,
  getEarthCamera,
  getStreamTable,
  getSunDirection,
  type Vector,
} from "./stream-scene";

const DEGREE = Math.PI / 180;
const NOW = new Date("2027-01-02T00:00:00Z");
const NO_TURN = { latitude: 0, longitude: 0 };
const dot = (a: readonly number[], b: readonly number[]) =>
  a.reduce((sum, value, axis) => sum + value * b[axis], 0);
const getPeak = (id: string) =>
  getNextPeak(
    METEOR_SHOWERS.find((shower) => shower.id === id)!,
    NOW,
  ).getTime();

test.each(STREAM_SHOWERS)("$id_dust_comes_from_the_known_radiant", ({ id, stream }) => {
  const shower = METEOR_SHOWERS.find((item) => item.id === id)!;
  const { ra, dec } = shower.radiant;
  const known: Vector = [
    Math.cos(dec * DEGREE) * Math.cos(ra * DEGREE),
    Math.cos(dec * DEGREE) * Math.sin(ra * DEGREE),
    Math.sin(dec * DEGREE),
  ];
  const crossing = getCrossing(stream, getPeak(id));
  expect(Math.acos(dot(crossing.radiant, known)) / DEGREE).toBeLessThan(4);
  // IMO 的速度；差距來自軌道與塵埃帶的差異
  expect(Math.abs(crossing.speed - shower.speed)).toBeLessThan(4);
});

test("earth_is_on_the_dust_at_the_peak", () => {
  const gaps = Object.fromEntries(
    STREAM_SHOWERS.map(({ id, stream }) => [id, getCrossing(stream, getPeak(id)).gap]),
  );
  for (const id of ["lyrids", "perseids", "draconids", "leonids", "geminids"]) {
    expect(gaps[id], id).toBeLessThan(0.025);
  }
  // 哈雷彗星現在的軌道離地球比較遠
  expect(gaps["eta-aquariids"]).toBeCloseTo(0.076, 2);
  expect(gaps.orionids).toBeCloseTo(0.158, 2);
  // 差三個月就不在塵埃帶上
  expect(getCrossing("swift-tuttle", getPeak("perseids") + 90 * 86_400_000).gap).toBeGreaterThan(
    0.5,
  );
});

test("stream_tables_follow_the_orbit_in_equal_steps_of_time", () => {
  for (const id of STREAM_IDS) {
    const { points, days } = getStreamTable(id);
    const distances = points.map((point) => Math.hypot(...point));
    expect(Math.min(...distances), id).toBeCloseTo(STREAM_ORBITS[id].perihelion, 1);
    expect(Math.max(...distances), id).toBeLessThan(4.5);
    // 克卜勒第二定律：離太陽近的時候走得快
    const step = days / (points.length - 1);
    const getSpeed = (index: number) =>
      Math.hypot(...points[index].map((value, axis) => value - points[index - 1][axis])) / step;
    const middle = (points.length - 1) / 2;
    expect(getSpeed(middle), id).toBeGreaterThan(getSpeed(1) * 1.5);
  }
});

test.each([0.9, 2.6])("the_sun_and_earth_stay_on_screen_all_year_at_aspect_%s", (aspect) => {
  for (let day = 0; day <= 365; day += 5) {
    const time = NOW.getTime() + day * 86_400_000;
    const camera = getCamera(time, NO_TURN, aspect);
    for (const at of [[0, 0, 0] as Vector, getEarth(time).at]) {
      const spot = projectToScreen(at, camera, aspect)!;
      expect(Math.abs(spot.x)).toBeLessThan(0.9);
      expect(Math.abs(spot.y)).toBeLessThan(0.85);
    }
  }
});

test("earth_moves_about_30_km_per_second_and_the_sun_is_behind_it", () => {
  const { at, velocity } = getEarth(getPeak("perseids"));
  expect(Math.hypot(...velocity)).toBeCloseTo(29.4, 0);
  expect(dot(at, velocity) / Math.hypot(...at) / Math.hypot(...velocity)).toBeCloseTo(0, 1);
  expect(dot(at, getSunDirection(getPeak("perseids")))).toBeLessThan(-0.98);
});

test.each(STREAM_SHOWERS)("$id_dust_falls_from_the_upper_left_beside_earth", ({ id, stream }) => {
  const time = getPeak(id);
  const { radiant } = getCrossing(stream, time);
  const sun = getSunDirection(time);
  const { axes, position } = getEarthCamera(radiant, sun, NO_TURN, 2);
  const [right, up, toward] = [0, 3, 6].map((start) => axes.slice(start, start + 3));
  for (const [a, b, expected] of [
    [right, right, 1],
    [up, up, 1],
    [right, up, 0],
    [right, toward, 0],
    [up, toward, 0],
  ] as const) {
    expect(dot(a, b)).toBeCloseTo(expected, 6);
  }
  expect(Math.hypot(...position)).toBeCloseTo(3.9, 6);
  expect(dot(radiant, right)).toBeLessThan(-0.6);
  expect(dot(radiant, up)).toBeGreaterThan(0.4);
  // 看得到晝夜交界
  expect(Math.abs(dot(sun, toward))).toBeLessThan(0.3);
});
