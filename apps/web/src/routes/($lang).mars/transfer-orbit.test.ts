import { expect, test } from "vite-plus/test";

import { getTransferPath } from "./transfer-orbit";

const EARTH = { longitude: 300, distanceAu: 0.98 };
const MARS = { longitude: 120, distanceAu: 1.6 };

test("transfer_path_runs_half_ellipse_from_earth_to_mars", () => {
  const path = getTransferPath(EARTH, MARS);
  const start = path[0];
  const end = path[path.length - 1];

  // 起點是近日點，在出發時的地球；終點是遠日點，在抵達時的火星
  expect(start.longitude).toBeCloseTo(EARTH.longitude);
  expect(start.distanceAu).toBeCloseTo(EARTH.distanceAu);
  expect(end.longitude).toBeCloseTo(MARS.longitude);
  expect(end.distanceAu).toBeCloseTo(MARS.distanceAu);

  // 太陽在焦點：中途黃經走過 90 度時，日距等於半正焦弦
  const middle = path[(path.length - 1) / 2];
  const latusRectum = (2 * start.distanceAu * end.distanceAu) / (start.distanceAu + end.distanceAu);
  expect(middle.longitude).toBeCloseTo(30);
  expect(middle.distanceAu).toBeCloseTo(latusRectum);
  for (let i = 1; i < path.length; i++) {
    expect(path[i].distanceAu).toBeGreaterThan(path[i - 1].distanceAu);
  }
});
