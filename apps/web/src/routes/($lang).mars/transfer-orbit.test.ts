import { expect, test } from "vite-plus/test";

import { getOrbitPath } from "@/lib/astronomy/mars.server";

import { getTransferPath } from "./transfer-orbit";

const EARTH = { longitude: 300, distanceAu: 0.98 };

test("transfer_path_runs_half_ellipse_from_earth_to_mars_orbit", () => {
  const marsPath = getOrbitPath("mars", new Date("2029-01-06T00:00:00Z"));
  const path = getTransferPath(EARTH, marsPath);
  const start = path[0];
  const end = path[path.length - 1];

  // 起點是近日點，在地球的位置；終點是遠日點，在太陽另一側的火星軌道上
  expect(start.longitude).toBeCloseTo(EARTH.longitude);
  expect(start.distanceAu).toBeCloseTo(EARTH.distanceAu);
  expect(end.longitude).toBeCloseTo(120);
  const nearest = marsPath.reduce((a, b) =>
    Math.abs(b.longitude - 120) < Math.abs(a.longitude - 120) ? b : a,
  );
  expect(Math.abs(end.distanceAu - nearest.distanceAu)).toBeLessThan(0.005);

  // 太陽在焦點：中途黃經走過 90 度時，日距等於半正焦弦
  const middle = path[(path.length - 1) / 2];
  const latusRectum = (2 * start.distanceAu * end.distanceAu) / (start.distanceAu + end.distanceAu);
  expect(middle.longitude).toBeCloseTo(30);
  expect(middle.distanceAu).toBeCloseTo(latusRectum);
  for (let i = 1; i < path.length; i++) {
    expect(path[i].distanceAu).toBeGreaterThan(path[i - 1].distanceAu);
  }
});
