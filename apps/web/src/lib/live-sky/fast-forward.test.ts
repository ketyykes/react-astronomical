import { expect, test } from "vite-plus/test";

import { getBodyPosition } from "@/lib/astronomy/sky-frame";
import { createSkyFrame } from "@/lib/astronomy/sky-frame.server";
import { CITIES } from "@/lib/cities";

import { easeProgress, FAST_FORWARD_END_ALTITUDE, getFastForwardEnd } from "./fast-forward";

const HOUR = 3_600_000;
const [taipei] = CITIES;
const getSun = (frame: Parameters<typeof getFastForwardEnd>[0], time: number) =>
  getBodyPosition(frame, "sun", time).altitude;

test("fast_forward_ends_before_sunrise", () => {
  // 台北 2027/1/1 20:00；當天日出 6:39，太陽低於地平線 7 度約在日出前 30 分鐘
  const start = Date.parse("2027-01-01T20:00:00+08:00");
  const frame = createSkyFrame(start, start + 24 * HOUR, taipei);
  const end = getFastForwardEnd(frame)!;

  expect(end).toBeGreaterThan(Date.parse("2027-01-02T06:00:00+08:00"));
  expect(end).toBeLessThan(Date.parse("2027-01-02T06:20:00+08:00"));
  expect(getSun(frame, end)).toBeCloseTo(FAST_FORWARD_END_ALTITUDE, 1);
});

test("no_fast_forward_when_dawn_is_near", () => {
  const start = Date.parse("2027-01-02T05:50:00+08:00");
  expect(getFastForwardEnd(createSkyFrame(start, start + 24 * HOUR, taipei))).toBeNull();
});

test("every_city_all_year_has_an_end", () => {
  for (const city of CITIES) {
    for (let month = 0; month < 12; month += 1) {
      const noon = Date.UTC(2027, month, 21, 12) - city.longitude * 240_000;
      const frame = createSkyFrame(noon + 9 * HOUR, noon + 33 * HOUR, city);
      if (getSun(frame, frame.start) > FAST_FORWARD_END_ALTITUDE) continue;
      const end = getFastForwardEnd(frame);
      expect(end, `${city.id} ${month + 1}`).not.toBeNull();
      expect(end! - frame.start).toBeLessThan(17 * HOUR);
    }
  }
});

test("progress_eases_in_and_out", () => {
  expect(easeProgress(0)).toBe(0);
  expect(easeProgress(1)).toBe(1);
  expect(easeProgress(0.5)).toBeCloseTo(0.5);
  expect(easeProgress(0.05)).toBeLessThan(0.05);
  expect(easeProgress(0.95)).toBeGreaterThan(0.95);
});
