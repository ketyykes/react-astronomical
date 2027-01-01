import { expect, test } from "vite-plus/test";

import { getMarsDisc } from "./mars-disc.server";

// JPL Horizons 的數值（度），西經改成東經；兩邊的緯度定義差不到 0.4 度
const HORIZONS = [
  ["2027-01-01T10:00:00Z", -26.16, 22.92, -58.51, 17.29, 0.929],
  ["2027-01-26T10:00:00Z", -159.91, 21.94, -179.96, 20.57, 0.973],
] as const;

test("mars_disc_matches_jpl_horizons", () => {
  for (const [date, earthLon, earthLat, sunLon, sunLat, lit] of HORIZONS) {
    const { earth, sun, litFraction } = getMarsDisc(new Date(date));
    expect(Math.abs(earth.longitude - earthLon)).toBeLessThan(0.3);
    expect(Math.abs(earth.latitude - earthLat)).toBeLessThan(0.5);
    expect(Math.abs(sun.longitude - sunLon)).toBeLessThan(0.3);
    expect(Math.abs(sun.latitude - sunLat)).toBeLessThan(0.5);
    expect(litFraction).toBeCloseTo(lit, 2);
  }
});

test("nearest_region_follows_rotation", () => {
  // 火星約 24 小時 37 分自轉一圈，半圈後看到的是另一面
  const morning = getMarsDisc(new Date("2027-01-01T10:00:00Z"));
  const evening = getMarsDisc(new Date("2027-01-01T22:18:00Z"));
  expect(morning.region).toBe("chryse");
  expect(evening.region).toBe("elysium");
});
