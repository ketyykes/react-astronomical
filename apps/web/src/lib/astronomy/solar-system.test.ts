import {
  Body,
  HelioVector,
  RotateVector,
  Rotation_EQJ_ECL,
  SphereFromVector,
} from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { KM_PER_AU } from "@/lib/astronomy/constants";
import {
  getPlanetOrbit,
  getPlanetPositions,
  SOLAR_SYSTEM_PLANETS,
} from "@/lib/astronomy/solar-system";
import { isSelectableDate } from "@/lib/calendar-date";

const DAY = 86_400_000;
const START = Date.parse("1900-01-01T12:00:00Z");
const END = Date.parse("2100-12-31T12:00:00Z");
// 與各行星公轉週期都不成整數比，避免總是取樣到軌道的同一段
const STEP_DAYS = 37;
const TO_ECLIPTIC = Rotation_EQJ_ECL();
const BODIES = {
  mercury: Body.Mercury,
  venus: Body.Venus,
  earth: Body.Earth,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
};

function getAngleBetween(a: number, b: number): number {
  return Math.abs(((a - b + 540) % 360) - 180);
}

describe("太陽系位置計算", () => {
  test("planet_positions_match_ephemeris", () => {
    for (let time = START; time <= END; time += STEP_DAYS * DAY) {
      const date = new Date(time);
      const positions = getPlanetPositions(date);
      const earth = HelioVector(Body.Earth, date);
      expect(positions.map(({ id }) => id)).toEqual([...SOLAR_SYSTEM_PLANETS]);

      for (const position of positions) {
        const label = `${position.id} ${date.toISOString()}`;
        // 星曆是 J2000 赤道座標，轉成 J2000 黃道座標再比對
        const vector = HelioVector(BODIES[position.id], date);
        const { lon, lat, dist } = SphereFromVector(RotateVector(TO_ECLIPTIC, vector));

        expect(getAngleBetween(position.longitude, lon), label).toBeLessThan(0.5);
        expect(Math.abs(position.latitude - lat), label).toBeLessThan(0.5);
        expect(Math.abs(position.sunDistanceAu / dist - 1), label).toBeLessThan(0.01);

        if (position.id === "earth") {
          expect(position.earthDistanceAu).toBe(0);
          continue;
        }
        const earthDistance = Math.hypot(
          vector.x - earth.x,
          vector.y - earth.y,
          vector.z - earth.z,
        );
        expect(Math.abs(position.earthDistanceAu / earthDistance - 1), label).toBeLessThan(0.01);
      }
    }
  });

  test("mars_opposition_is_aligned", () => {
    const positions = getPlanetPositions(new Date("2027-02-19T12:00:00Z"));
    const earth = positions.find(({ id }) => id === "earth")!;
    const mars = positions.find(({ id }) => id === "mars")!;
    const distanceKm = mars.earthDistanceAu * KM_PER_AU;

    expect(getAngleBetween(mars.longitude, earth.longitude)).toBeLessThan(0.5);
    expect(mars.sunDistanceAu).toBeGreaterThan(earth.sunDistanceAu);
    expect(Math.abs(distanceKm / 101_000_000 - 1)).toBeLessThan(0.01);
    // 光走 1.01 億公里約 5 分 38 秒
    expect(Math.abs(mars.lightTimeSeconds - 338)).toBeLessThan(4);
  });

  test("planets_lie_on_their_orbits", () => {
    for (const date of [new Date(START), new Date("2027-02-19T12:00:00Z"), new Date(END)]) {
      for (const { id, x, y, sunDistanceAu } of getPlanetPositions(date)) {
        const orbit = getPlanetOrbit(id, date);
        const gaps = orbit.map((point) => Math.hypot(point.x - x, point.y - y));

        // 120 點的間距約為半長軸的 0.05 倍，行星到最近一點不超過間距的一半
        expect(Math.min(...gaps), id).toBeLessThan(sunDistanceAu * 0.035);
      }
    }
  });

  test("selectable_dates_exist_and_are_in_range", () => {
    for (const date of ["1900-01-01", "2028-02-29", "2100-12-31"]) {
      expect(isSelectableDate(date), date).toBe(true);
    }
    for (const date of ["1899-12-31", "2101-01-01", "2027-02-29", "2027-13-01", "2027-2-1", ""]) {
      expect(isSelectableDate(date), date).toBe(false);
    }
  });
});
