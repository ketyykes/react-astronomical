import {
  AngleBetween,
  Observer,
  SiderealTime,
  VectorFromSphere,
  Spherical,
} from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { CONSTELLATIONS } from "@/lib/astronomy/constellations.server";
import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";
import { findShower } from "@/lib/astronomy/meteor-showers.server";
import { MOON_SIDES } from "@/lib/astronomy/moon-neighbors.server";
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

test("guide_star_direction_matches_parallactic_angle", () => {
  const toVector = (ra: number, dec: number) => VectorFromSphere(new Spherical(dec, ra, 1), now);
  let count = 0;
  for (const { id, radiant } of METEOR_SHOWERS) {
    const star = CONSTELLATIONS.flatMap(({ stars }) => stars).find(
      (item) => item.id === GUIDE_STARS[id],
    )!;
    const separation = AngleBetween(
      toVector(star.rightAscension, star.declination),
      toVector(radiant.ra, radiant.dec),
    );
    // 太遠就不算在旁邊
    expect(separation, id).toBeLessThan(25);

    for (const city of CITIES) {
      const guide = getDetails(id, city.id).sky?.guide;
      if (!guide) continue;
      count += 1;
      expect(guide.degrees, `${id} ${city.id}`).toBeCloseTo(separation, 0);

      // 由恆星指向輻射點的位置角，減去天頂的位置角（視差角）；由北往東是逆時針
      const observer = new Observer(city.latitude, city.longitude, 0);
      const { time } = getDetails(id, city.id).best!;
      const hour = (SiderealTime(time) * 15 + observer.longitude - star.rightAscension) * DEGREE;
      const [latitude, declination] = [city.latitude * DEGREE, star.declination * DEGREE];
      const zenith = Math.atan2(
        Math.sin(hour),
        Math.tan(latitude) * Math.cos(declination) - Math.sin(declination) * Math.cos(hour),
      );
      const difference = (radiant.ra - star.rightAscension) * DEGREE;
      const target = radiant.dec * DEGREE;
      const position = Math.atan2(
        Math.sin(difference) * Math.cos(target),
        Math.sin(target) * Math.cos(declination) -
          Math.cos(target) * Math.sin(declination) * Math.cos(difference),
      );
      const angle = (zenith - position) / DEGREE;
      const error = angle - MOON_SIDES.indexOf(guide.side) * 45;
      // 沒有換算歲差，邊界上多留 1.5 度
      expect(Math.abs((((error % 360) + 540) % 360) - 180), `${id} ${city.id}`).toBeLessThan(24);
    }
  }
  expect(count).toBeGreaterThan(100);
});

test("guide_star_must_be_up", () => {
  for (const { id } of METEOR_SHOWERS) {
    for (const city of CITIES) {
      const { sky } = getDetails(id, city.id);
      if (sky?.guide) expect(sky.guide.altitude, `${id} ${city.id}`).toBeGreaterThanOrEqual(10);
    }
  }
});
