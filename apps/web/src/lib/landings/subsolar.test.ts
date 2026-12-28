import { SearchMoonPhase } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { getSubsolarPoint } from "./subsolar.server";

/** 兩個經度相差的度數，範圍 0 至 180 */
function getSeparation(a: number, b: number) {
  return Math.abs(((((a - b) % 360) + 540) % 360) - 180);
}

test("subsolar_point_matches_lunar_phase", () => {
  // 月球的天平動最多約 8 度，直射點會在這個範圍內偏離
  for (const [phase, longitude] of [
    [0, 180],
    [90, 90],
    [180, 0],
    [270, -90],
  ]) {
    for (const start of ["2026-01-01", "2026-07-01", "2027-03-01"]) {
      const { date } = SearchMoonPhase(phase, new Date(start), 40)!;
      const sun = getSubsolarPoint("moon", date);
      expect(getSeparation(sun.longitude, longitude), `${phase} ${start}`).toBeLessThan(9);
      expect(Math.abs(sun.latitude)).toBeLessThan(1.6);
    }
  }

  // NASA GISS 的 Mars24 範例：直射點的經度，以及由行星地理緯度換算的行星中心緯度
  for (const [time, longitude, latitude] of [
    ["2000-01-06T00:00:00Z", -174.726, -24.97],
    // 精神號預定著陸處當天的午夜
    ["2004-01-03T13:46:31Z", -4.705, -13.27],
  ] as const) {
    const sun = getSubsolarPoint("mars", new Date(time));
    expect(getSeparation(sun.longitude, longitude), time).toBeLessThan(0.1);
    expect(Math.abs(sun.latitude - latitude), time).toBeLessThan(0.1);
  }
});
