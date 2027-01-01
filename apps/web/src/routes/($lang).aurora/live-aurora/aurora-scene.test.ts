import { expect, test } from "vite-plus/test";

import { AURORA_PLACES, resolveAuroraPlace } from "@/lib/aurora/places";
import { getReach } from "@/lib/aurora/reach";
import { getDirectionKey } from "@/lib/direction";
import { getViewAxes, turnHead } from "@/lib/live-sky/view-direction";

import { getAuroraBand, getElevation, getStartView } from "./aurora-scene";

const yellowknife = resolveAuroraPlace("yellowknife");
const hobart = resolveAuroraPlace("hobart");
// 綠光最亮的高度與紅光的高度（公里）
const GREEN = 110;
const RED = 300;

test("band_matches_reach_shown_in_text", () => {
  // 文字說在上空時，極光帶已經越過頭頂；說太遠時，綠光在地平線以下或只差一點
  expect(getReach(yellowknife, 3)).toBe("overhead");
  const overhead = getAuroraBand(yellowknife, 3);
  expect(overhead.near).toBeLessThan(0);
  expect(overhead.far).toBeGreaterThan(0);

  expect(getReach(hobart, 1)).toBe("beyond");
  expect(getElevation(getAuroraBand(hobart, 1).near, GREEN)).toBeLessThan(2);
  expect(getElevation(getAuroraBand(hobart, 7).near, GREEN)).toBeGreaterThan(10);
});

test("aurora_is_hidden_when_text_says_too_far", () => {
  for (const place of AURORA_PLACES) {
    for (let kp = 0; kp <= 9; kp += 1) {
      const { visibility } = getAuroraBand(place, kp);
      const reach = getReach(place, kp);
      const name = `${place.id} Kp ${kp}`;
      if (reach === "beyond") expect(visibility, name).toBeLessThan(0.02);
      else if (reach === "distant") expect(visibility, name).toBeGreaterThan(0.1);
      else expect(visibility, name).toBe(1);
    }
  }
});

test("elevation_includes_curve_of_earth", () => {
  expect(getElevation(0, GREEN)).toBeCloseTo(90);
  // 在 1,000 公里外，110 公里高的光只比地平線高不到 2 度；沒有弧度的話是 6.3 度
  expect(getElevation(1000, GREEN)).toBeCloseTo(1.7, 1);
  expect(getElevation(1000, RED)).toBeGreaterThan(10);
  expect(getElevation(1500, GREEN)).toBeLessThan(0);
});

test("higher_kp_moves_band_closer_and_brighter", () => {
  const [quiet, storm] = [getAuroraBand(hobart, 2), getAuroraBand(hobart, 8)];
  expect(storm.near).toBeLessThan(quiet.near);
  expect(storm.strength).toBeGreaterThan(quiet.strength);
});

test("view_starts_toward_the_pole", () => {
  expect(getDirectionKey(getStartView(yellowknife.latitude).azimuth)).toBe("n");
  expect(getDirectionKey(getStartView(hobart.latitude).azimuth)).toBe("s");

  const [right, up, back] = getViewAxes({ azimuth: 0, altitude: 0 });
  expect(right[0]).toBeCloseTo(1);
  expect(up[2]).toBeCloseTo(1);
  expect(back[1]).toBeCloseTo(-1);
  // 面向東方時，右邊是南方
  expect(getViewAxes({ azimuth: 90, altitude: 0 })[0][1]).toBeCloseTo(-1);
});

test("turning_wraps_around_and_stays_above_ground", () => {
  const view = turnHead({ azimuth: 350, altitude: 24 }, Math.PI / 6, -Math.PI);
  expect(view.azimuth).toBeCloseTo(20);
  expect(view.altitude).toBe(8);
  expect(getDirectionKey(340)).toBe("n");
});
