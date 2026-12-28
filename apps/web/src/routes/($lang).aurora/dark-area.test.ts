import { Body, Equator, Horizon, Observer } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { POLAR_MAP_DEGREES, projectToPolarMap } from "@/lib/aurora/polar-map";

import { getDarkArea } from "./dark-area.server";

/** 以奇偶規則判斷點是否在路徑圍成的範圍內 */
function isInside(path: string, x: number, y: number): boolean {
  const rings = path
    .split("Z")
    .filter(Boolean)
    .map((ring) =>
      ring
        .slice(1)
        .split("L")
        .map((point) => point.split(" ").map(Number)),
    );
  let inside = false;
  for (const ring of rings) {
    for (const [index, [x1, y1]] of ring.entries()) {
      const [x2, y2] = ring.at(index - 1)!;
      if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) {
        inside = !inside;
      }
    }
  }
  return inside;
}

function getSunAltitude(date: Date, latitude: number, longitude: number) {
  const observer = new Observer(latitude, longitude, 0);
  const { ra, dec } = Equator(Body.Sun, date, observer, true, true);
  return Horizon(date, observer, ra, dec).altitude;
}

describe("地圖上天黑的範圍", () => {
  test("dark_area_matches_sun_altitude", () => {
    // 冬至、夏至、春分，以及太陽赤緯約 ±12 度時（分界線剛好通過極點附近）
    for (const time of [
      "2026-12-28T06:00:00Z",
      "2026-06-21T17:00:00Z",
      "2026-03-20T00:00:00Z",
      "2026-02-17T09:00:00Z",
      "2026-04-21T21:00:00Z",
      "2026-08-22T03:00:00Z",
      "2026-10-25T13:00:00Z",
    ]) {
      const date = new Date(time);
      for (const hemisphere of ["north", "south"] as const) {
        const path = getDarkArea(date, hemisphere);
        const sign = hemisphere === "north" ? 1 : -1;
        for (let distance = 1; distance <= POLAR_MAP_DEGREES; distance += 7) {
          for (let longitude = -180; longitude < 180; longitude += 15) {
            const latitude = sign * (90 - distance);
            const altitude = getSunAltitude(date, latitude, longitude);
            // 緊鄰分界線的不比對
            if (Math.abs(altitude + 12) < 0.4) continue;
            const { x, y } = projectToPolarMap({ latitude, longitude }, hemisphere);
            expect(isInside(path, x, y), `${time} ${latitude} ${longitude}`).toBe(altitude < -12);
          }
        }
      }
    }
  });
});
