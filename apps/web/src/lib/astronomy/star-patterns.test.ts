import { expect, test } from "vite-plus/test";

import {
  getConstellation,
  getHighestPosition,
  getTargetVisibilities,
} from "@/lib/astronomy/constellations.server";
import { CITIES, resolveCity } from "@/lib/cities";

import { DEEP_SKY_OBJECTS } from "./deep-sky-objects";
import { getStarPatterns } from "./star-patterns.server";

const TAIPEI = resolveCity("taipei");

test("winter_triangle_is_high_in_december", () => {
  const patterns = getStarPatterns(new Date("2026-12-30T12:00:00+08:00"), TAIPEI);
  const [winter, spring, summer] = patterns;
  // 三顆星的赤經約 6.8 時，12 月底在午夜前後通過正南方
  expect(winter.stars.map(({ star }) => star.name)).toEqual(["Sirius", "Betelgeuse", "Procyon"]);
  expect(winter.tonight!.altitude).toBeCloseTo(63.5, 0);
  expect(winter.tonight!.azimuth).toBeCloseTo(180, 0);
  expect(winter.tonight!.bestTime.toISOString()).toMatch(/^2026-12-30T16:/);
  // 天剛黑時還在西北方的低空
  expect(summer.tonight!.azimuth).toBeCloseTo(295, 0);
  expect(spring.tonight).not.toBeNull();

  const [winterInJune] = getStarPatterns(new Date("2027-06-15T12:00:00+08:00"), TAIPEI);
  expect(winterInJune.tonight).toBeNull();
  // 1 月 15 日晚上 9 點離最高點還有兩個多小時，2 月才適合
  expect(winterInJune.nextMonth).toBe(2);
});

test("patterns_need_every_star_above_ten_degrees", () => {
  for (const city of CITIES) {
    for (const month of ["01", "04", "07", "10"]) {
      for (const { id, stars, tonight } of getStarPatterns(
        new Date(`2027-${month}-15T04:00:00Z`),
        city,
      )) {
        if (!tonight) continue;
        const period = { start: tonight.bestTime, end: tonight.bestTime };
        for (const { star } of stars) {
          const { altitude } = getHighestPosition(star, period, city);
          expect(altitude, `${city.id} ${id} ${star.name}`).toBeGreaterThanOrEqual(10);
        }
      }
    }
  }
});

test("deep_sky_objects_belong_to_their_constellation", () => {
  expect(new Set(DEEP_SKY_OBJECTS.map(({ id }) => id)).size).toBe(DEEP_SKY_OBJECTS.length);
  for (const { id, constellation, rightAscension, declination } of DEEP_SKY_OBJECTS) {
    const center = getConstellation(constellation)!;
    const toRadians = Math.PI / 180;
    const cosine =
      Math.sin(declination * toRadians) * Math.sin(center.declination * toRadians) +
      Math.cos(declination * toRadians) *
        Math.cos(center.declination * toRadians) *
        Math.cos((rightAscension - center.rightAscension) * toRadians);
    expect(Math.acos(cosine) / toRadians, id).toBeLessThan(25);
  }
});

test("orion_nebula_is_up_in_winter", () => {
  const index = DEEP_SKY_OBJECTS.findIndex(({ id }) => id === "orion-nebula");
  const winter = getTargetVisibilities(DEEP_SKY_OBJECTS, new Date("2027-01-15T04:00:00Z"), TAIPEI);
  // 赤緯 −5.4 度，台北最高約 60 度
  expect(winter[index].tonight!.altitude).toBeCloseTo(59.6, 0);
  const summer = getTargetVisibilities(DEEP_SKY_OBJECTS, new Date("2027-06-15T04:00:00Z"), TAIPEI);
  expect(summer[index].tonight).toBeNull();
  // 杜鵑座 47 在台北永遠升不到 10 度
  const tucanae = DEEP_SKY_OBJECTS.findIndex(({ id }) => id === "47-tucanae");
  expect(winter[tucanae]).toEqual({ nextMonth: null, tonight: null });
});
