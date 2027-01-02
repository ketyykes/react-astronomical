import { describe, expect, test } from "vite-plus/test";

import { LIGHT_YEAR, SCALE_OBJECTS, type ScaleObjectId } from "@/lib/physics/cosmic-scale";

import { CLOUD_IDS, createCloud, POINT_SIZE } from "./point-clouds";
import { BODIES, getBackdrop, getOrbits, getTurn } from "./scale-bodies";

const getMeters = (id: ScaleObjectId) => SCALE_OBJECTS.find((object) => object.id === id)!.meters;

describe("照片的比例", () => {
  // 視野（角分）與距離（光年）：https://www.eso.org/public/images/ 各張照片的頁面
  test.each([
    ["dark-cloud", (6.83 * 1190) / 1280, 410],
    ["orion-nebula", 59.95, 1344],
    ["tarantula-nebula", (62.4 * 2050) / 4000, 161_000],
    ["large-magellanic-cloud", 461.9, 163_000],
  ] as const)("%s_matches_its_field_of_view", (id, minutes, distance) => {
    const body = BODIES[id]!;
    const width = Math.tan(((minutes / 60) * Math.PI) / 180) * distance * LIGHT_YEAR;
    expect(body.kind === "photo" && (body.width * getMeters(id)) / width).toBeCloseTo(1, 1);
  });

  test("taiwan_photo_spans_443_kilometers", () => {
    const body = BODIES.taiwan!;
    expect(body.kind === "photo" && (body.height * getMeters("taiwan")) / 443_000).toBeCloseTo(
      1,
      2,
    );
  });
});

test("every_object_off_the_ground_is_drawn", () => {
  const ids = SCALE_OBJECTS.map(({ id }) => id);
  // 人、藍鯨、台北 101 與聖母峰沿用比例圖的輪廓
  expect(ids.slice(0, 4).some((id) => id in BODIES)).toBe(false);
  expect(ids.slice(4).filter((id) => !(id in BODIES))).toEqual([]);
});

test("clouds_stay_inside_their_object", async () => {
  for (const id of CLOUD_IDS) {
    const points = await createCloud(id);
    let farthest = 0;
    for (let index = 0; index < points.length; index += POINT_SIZE) {
      farthest = Math.max(
        farthest,
        Math.hypot(points[index], points[index + 1], points[index + 2]),
      );
    }
    expect(farthest, id).toBeLessThan(1.06);
    expect(points.length / POINT_SIZE, id).toBeGreaterThan(100);
  }
});

test("planets_orbit_at_their_real_pace", () => {
  const [before, after] = [getOrbits(0), getOrbits(1)];
  const getTurned = (planet: number) => after[planet * 2 + 1] - before[planet * 2 + 1];
  // 木星 11.86 年、土星 29.46 年轉一圈
  expect(getTurned(4) / getTurned(5)).toBeCloseTo(29.46 / 11.86, 5);
  expect(before[7 * 2]).toBe(1);
});

test("moon_keeps_the_same_face_toward_us", () => {
  const moon = BODIES.moon!;
  expect(moon.kind === "sphere" && getTurn(moon, 100)).toBe(0);
});

test("backdrop_goes_from_dusk_to_stars_to_galaxies", () => {
  expect(getBackdrop(0.5)).toEqual({ dusk: 1, stars: 0, galaxies: 0 });
  expect(getBackdrop(10)).toEqual({ dusk: 0, stars: 1, galaxies: 0 });
  expect(getBackdrop(23.5).galaxies).toBeGreaterThan(0.9);
  expect(getBackdrop(27.1)).toEqual({ dusk: 0, stars: 0, galaxies: 0 });
});
