import { AngleBetween, Spherical, VectorFromSphere } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { CONSTELLATIONS } from "@/lib/astronomy/constellations.server";
import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";
import { findShower } from "@/lib/astronomy/meteor-showers.server";
import { CITIES, resolveCity } from "@/lib/cities";

import { GUIDE_STARS } from "./radiant-sky.server";
import { getShowerDetails } from "./shower-details.server";

const DEGREE = Math.PI / 180;
const now = new Date("2026-12-31T12:00:00+08:00");

const getDetails = (id: string, city: string) =>
  getShowerDetails(findShower(id)!, now, resolveCity(city));

test("radiant_is_marked_where_the_answer_says", () => {
  for (const { id } of METEOR_SHOWERS) {
    for (const city of CITIES) {
      const { best, sky } = getDetails(id, city.id);
      if (!best) {
        expect(sky, `${id} ${city.id}`).toBeNull();
        continue;
      }
      expect(sky!.chart.time).toEqual(best.time);
      // 立體投影：北在上、東在左
      const radius = 100 * Math.tan(((90 - best.radiantAltitude) / 2) * DEGREE);
      const azimuth = best.radiantAzimuth * DEGREE;
      expect(sky!.radiant.x, `${id} ${city.id}`).toBeCloseTo(-radius * Math.sin(azimuth), 0);
      expect(sky!.radiant.y, `${id} ${city.id}`).toBeCloseTo(-radius * Math.cos(azimuth), 0);
    }
  }
});

test("moon_is_the_one_of_that_moment", () => {
  // 2027 年 1 月 4 日是殘月，8 月 13 日是盈凸月
  expect(getDetails("quadrantids", "taipei").sky!.moon.phase).toBe("waningCrescent");
  expect(getDetails("perseids", "taipei").sky!.moon.phase).toBe("waxingGibbous");
});

test("guide_star_distance_matches_catalog", () => {
  const toVector = (ra: number, dec: number) => VectorFromSphere(new Spherical(dec, ra, 1), now);
  for (const { id, radiant } of METEOR_SHOWERS) {
    const star = CONSTELLATIONS.flatMap(({ stars }) => stars).find(
      (item) => item.id === GUIDE_STARS[id],
    )!;
    const separation = AngleBetween(
      toVector(star.rightAscension, star.declination),
      toVector(radiant.ra, radiant.dec),
    );
    // 太遠就不好找
    expect(separation, id).toBeLessThan(25);

    for (const city of CITIES) {
      const guide = getDetails(id, city.id).sky?.guide;
      if (guide) expect(guide.degrees, `${id} ${city.id}`).toBeCloseTo(separation, 0);
    }
  }
});

test("guide_star_must_be_up", () => {
  for (const { id } of METEOR_SHOWERS) {
    for (const city of CITIES) {
      const { sky } = getDetails(id, city.id);
      if (sky?.guide) expect(sky.guide.altitude, `${id} ${city.id}`).toBeGreaterThanOrEqual(10);
    }
  }
  // 北落師門在倫敦只有 8 度，仍有星圖
  const { sky } = getDetails("southern-delta-aquariids", "london");
  expect(sky).not.toBeNull();
  expect(sky!.guide).toBeNull();
});
