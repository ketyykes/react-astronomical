import { expect, test } from "vite-plus/test";

import { getMoonState } from "@/lib/astronomy/moon.server";

import { getMoonSurface } from "./moon-surface.server";

/** 某個時刻的月面 */
function getSurface(time: string) {
  const date = new Date(time);
  return getMoonSurface(date, getMoonState(date).phaseAngle);
}

test("sun_longitude_matches_horizons", () => {
  // JPL Horizons 的 observer 表（地心、月球、QUANTITIES 15），2027 年每 33 天的 13:00 UTC
  const cases: [string, number][] = [
    ["2027-01-01", 256.526],
    ["2027-02-03", 215.208],
    ["2027-03-08", 173.535],
    ["2027-04-10", 131.332],
    ["2027-05-13", 88.616],
    ["2027-06-15", 45.53],
    ["2027-07-18", 2.281],
    ["2027-08-20", 319.144],
    ["2027-09-22", 276.382],
    ["2027-10-25", 234.131],
    ["2027-11-27", 192.383],
    ["2027-12-30", 150.994],
  ];
  for (const [date, expected] of cases) {
    const { sunLongitude } = getSurface(`${date}T13:00:00Z`);
    const difference = ((sunLongitude - expected + 540) % 360) - 180;
    expect(Math.abs(difference), date).toBeLessThan(0.5);
  }
});

test("lit_seas_follow_the_phase", () => {
  // 望 2027-09-15 23:03 UTC、上弦 2027-01-15 20:34 UTC、下弦 2027-01-29 10:55 UTC
  expect(getSurface("2027-09-15T23:03:00Z").litSeas).toHaveLength(10);
  // 冷海橫跨東西兩半，中心靠近中央，上弦與下弦都可能照到
  expect(getSurface("2027-01-15T20:34:00Z").litSeas).toEqual([
    "frigoris",
    "serenitatis",
    "crisium",
    "tranquillitatis",
    "fecunditatis",
    "nectaris",
  ]);
  expect(getSurface("2027-01-29T10:55:00Z").litSeas).toEqual([
    "frigoris",
    "imbrium",
    "procellarum",
    "nubium",
    "humorum",
  ]);
  expect(getSurface("2027-01-08T12:00:00Z").litSeas).toEqual([]);
});

test("craters_near_terminator_have_low_sun", () => {
  // 上弦後一到四天，太陽依序照到第谷、哥白尼、克卜勒與阿里斯塔克斯
  expect(getSurface("2027-01-17T12:00:00Z").shadowedCraters).toContain("tycho");
  expect(getSurface("2027-01-18T12:00:00Z").shadowedCraters).toEqual(["kepler"]);
  expect(getSurface("2027-01-20T00:00:00Z").shadowedCraters).toContain("aristarchus");
  expect(getSurface("2027-01-22T12:00:00Z").shadowedCraters).toEqual([]);
  expect(getSurface("2027-01-12T12:00:00Z").shadowedCraters).toEqual([]);
});
