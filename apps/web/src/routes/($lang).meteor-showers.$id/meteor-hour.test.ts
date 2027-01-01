import { expect, test } from "vite-plus/test";

import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";
import { findShower } from "@/lib/astronomy/meteor-showers.server";
import { CITIES, resolveCity } from "@/lib/cities";

import { FOCAL, HOUR_SECONDS, unpackMeteors } from "./live-meteors/meteor-hour";
import { getShowerDetails } from "./shower-details.server";

const now = new Date("2026-12-31T12:00:00+08:00");
const getDetails = (id: string, city: string) =>
  getShowerDetails(findShower(id)!, now, resolveCity(city));
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

test("hour_has_as_many_meteors_as_the_answer", () => {
  for (const { id } of METEOR_SHOWERS) {
    for (const city of CITIES) {
      const { best, hour } = getDetails(id, city.id);
      if (!best) {
        expect(hour, `${id} ${city.id}`).toBeNull();
        continue;
      }
      const meteors = unpackMeteors(hour!.meteors);
      expect(meteors, `${id} ${city.id}`).toHaveLength(best.rate);
      for (const { from, to, start, duration } of meteors) {
        expect(start + duration).toBeLessThan(HOUR_SECONDS);
        // 手機也看得到：畫面左右各 50、上緣有淡出
        for (const [x, y] of [from, to]) {
          expect(Math.abs(x)).toBeLessThan(48);
          expect(y).toBeGreaterThan(-42);
          expect(y).toBeLessThan(48);
        }
        // 不會飛到地平線下
        expect(Math.max(from[1], to[1]), `${id} ${city.id}`).toBeLessThan(hour!.horizon);
      }
    }
  }
});

test("meteors_point_away_from_the_radiant", () => {
  const { hour } = getDetails("geminids", "taipei");
  const { radiant } = hour!;
  const meteors = unpackMeteors(hour!.meteors);
  for (const { from, to } of meteors) {
    const out = [from[0] - radiant.x, from[1] - radiant.y];
    const path = [to[0] - from[0], to[1] - from[1]];
    const size = Math.hypot(out[0], out[1]) * Math.hypot(path[0], path[1]);
    // 座標只留一位小數，很短的流星方向誤差較大
    const tolerance = 0.2 / Math.hypot(path[0], path[1]) + 0.02;
    expect(Math.abs(out[0] * path[1] - out[1] * path[0]) / size).toBeLessThan(tolerance);
    expect(out[0] * path[0] + out[1] * path[1]).toBeGreaterThan(0);
  }
});

test("faster_showers_have_longer_meteors", () => {
  const getLength = (id: string) => {
    const meteors = unpackMeteors(getDetails(id, "taipei").hour!.meteors);
    return mean(
      meteors.map(
        ({ from, to, duration }) => Math.hypot(to[0] - from[0], to[1] - from[1]) / duration,
      ),
    );
  };
  // 兩場的輻射點都很高；獅子座每秒 71 公里，金牛座南支 27 公里
  expect(getLength("leonids")).toBeGreaterThan(getLength("southern-taurids") * 1.5);
});

test("view_matches_the_sky_of_that_moment", () => {
  const { hour, best } = getDetails("quadrantids", "taipei");
  const { axes, radiant, altitude, horizon } = hour!;
  // 輻射點的赤道座標經過即時畫面的鏡頭，要落在圖上標的位置
  const { ra, dec } = findShower("quadrantids")!.radiant;
  const [a, d] = [(ra * Math.PI) / 180, (dec * Math.PI) / 180];
  const vector = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  const [x, y, z] = [0, 3, 6].map((offset) =>
    vector.reduce((sum, value, index) => sum + value * axes[offset + index], 0),
  );
  expect((FOCAL * x) / -z).toBeCloseTo(radiant.x, 0);
  expect((-FOCAL * y) / -z).toBeCloseTo(radiant.y, 0);
  expect(radiant.x).toBeCloseTo(0, 0);
  // 仰角比地平線高多少
  expect(((Math.atan(horizon / FOCAL) - Math.atan(radiant.y / FOCAL)) * 180) / Math.PI).toBeCloseTo(
    best!.radiantAltitude,
    0,
  );
  expect(altitude).toBe(Math.round(best!.radiantAltitude - 22));
});
