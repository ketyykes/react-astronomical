import { Body, RotationAxis } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { getPlanetPositions, SOLAR_SYSTEM_PLANETS } from "@/lib/astronomy/solar-system";

import { getMapVector } from "../map-scale";
import { closeUpPose, project } from "./camera";
import { getBodyRadius, getPole, getSunRadius } from "./planet-bodies";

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
const OBLIQUITY = (23.4392911 * Math.PI) / 180;

describe("planet bodies", () => {
  test("poles match the ephemeris library", () => {
    for (const id of SOLAR_SYSTEM_PLANETS) {
      const { north } = RotationAxis(BODIES[id], new Date("2027-01-01T12:00:00Z"));
      // 赤道座標轉到黃道座標
      const y = north.y * Math.cos(OBLIQUITY) + north.z * Math.sin(OBLIQUITY);
      const z = -north.y * Math.sin(OBLIQUITY) + north.z * Math.cos(OBLIQUITY);
      const pole = getPole(id);
      const cosine = pole[0] * north.x + pole[1] * y + pole[2] * z;
      // 海王星的自轉軸受海衛一牽引，會來回擺動約 0.7 度，其他行星幾乎不變
      expect(cosine, id).toBeGreaterThan(Math.cos((0.8 * Math.PI) / 180));
    }
  });

  test("sun never covers a planet", () => {
    for (const trueness of [0, 1]) {
      const sunRadius = getSunRadius(trueness);
      for (const month of [0, 3, 6, 9]) {
        for (const position of getPlanetPositions(new Date(Date.UTC(2027, month)))) {
          const radius = getBodyRadius(position.id, trueness);
          expect(sunRadius, position.id).toBeGreaterThan(radius);

          const vector = getMapVector(position, trueness);
          expect(Math.hypot(...vector), position.id).toBeGreaterThan(sunRadius + radius);

          // 靠近看時，太陽在行星旁邊
          const pose = closeUpPose(vector, radius, { yaw: 0, pitch: 0 });
          const planet = project(pose, vector);
          const sun = project(pose, [0, 0, 0]);
          // 在鏡頭後面時不會畫
          if (sun.scale === 0) continue;
          expect(Math.hypot(sun.x - planet.x, sun.y - planet.y), position.id).toBeGreaterThan(
            radius * planet.scale + getSunRadius(trueness, 1) * sun.scale,
          );
        }
      }
    }
  });

  test("sizes keep the real order", () => {
    const sizes = [...SOLAR_SYSTEM_PLANETS].sort(
      (a, b) => getBodyRadius(a, 0) - getBodyRadius(b, 0),
    );
    expect(sizes).toEqual([
      "mercury",
      "mars",
      "venus",
      "earth",
      "neptune",
      "uranus",
      "saturn",
      "jupiter",
    ]);
  });
});
