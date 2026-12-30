import { describe, expect, test } from "vite-plus/test";

import { getDistanceToCity } from "./city-distance";

describe("getDistanceToCity", () => {
  test("distance_is_a_straight_line_through_earth", () => {
    const taipei = { latitude: 25.03, longitude: 121.56 };
    // 正上方時就是高度
    expect(getDistanceToCity({ ...taipei, altitudeKm: 420 }, taipei)).toBeCloseTo(420, 6);
    // 赤道上相對的兩點是地球直徑加上高度
    expect(
      getDistanceToCity(
        { latitude: 0, longitude: -90, altitudeKm: 420 },
        { latitude: 0, longitude: 90 },
      ),
    ).toBeCloseTo(2 * 6378.137 + 420, 6);
    // 北極到赤道：兩個半徑互相垂直，極半徑為 6356.752 公里
    expect(
      getDistanceToCity(
        { latitude: 90, longitude: 0, altitudeKm: 0 },
        { latitude: 0, longitude: 0 },
      ),
    ).toBeCloseTo(Math.hypot(6378.137, 6356.752), 2);
  });
});
