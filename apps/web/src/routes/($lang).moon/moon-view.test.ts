import { describe, expect, test } from "vite-plus/test";

import { getMoonNight } from "@/lib/astronomy/moon.server";
import { addDays } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";

import { getMoonMonthViews } from "./moon-month.server";
import { getMoonSurface } from "./moon-surface.server";
import { getViewAt, MONTH_NIGHTS } from "./moon-view";

const taipei = resolveCity("taipei");
const START = "2027-01-08";
const views = getMoonMonthViews(START, taipei);

describe("moon month", () => {
  test("every night matches the page of that night", () => {
    expect(views).toHaveLength(MONTH_NIGHTS + 1);
    for (const [index, view] of views.entries()) {
      const date = addDays(START, index);
      const night = getMoonNight(date, taipei);
      expect(view.percent, date).toBe(Math.round(night.illumination * 100));
      // 距離由另一套公式算出，視大小和它成反比
      expect(view.size * night.distanceKm, date).toBeGreaterThan(384_400 * 0.997);
      expect(view.size * night.distanceKm, date).toBeLessThan(384_400 * 1.003);
      // 台北晚上 9 點是世界時 13 點，和月面圖用同一個直射點
      const surface = getMoonSurface(new Date(`${date}T13:00:00Z`), night.phaseAngle);
      expect(view.sunLongitude, date).toBeCloseTo(surface.sunLongitude, 1);
    }
  });

  test("a month covers one full cycle within the known wobble", () => {
    // 1 月 8 日新月、1 月 22 日滿月
    expect(views[0].percent).toBe(0);
    expect(views[14].percent).toBe(100);
    expect(views[29].percent).toBeLessThan(2);
    // 天平動：緯度最多約 6.9 度、經度最多約 8 度
    for (const { latitude, longitude, size } of views) {
      expect(Math.abs(latitude)).toBeLessThan(7);
      expect(Math.abs(longitude)).toBeLessThan(8.2);
      expect(size).toBeGreaterThan(0.94);
      expect(size).toBeLessThan(1.09);
    }
  });

  test("in between nights the shadow keeps moving the same way", () => {
    let previous = getViewAt(views, 0).sunLongitude;
    for (let position = 0.25; position <= MONTH_NIGHTS; position += 0.25) {
      const { sunLongitude } = getViewAt(views, position);
      const step = (previous - sunLongitude + 360) % 360;
      expect(step, String(position)).toBeGreaterThan(2);
      expect(step, String(position)).toBeLessThan(4.2);
      previous = sunLongitude;
    }
    expect(previous).toBeCloseTo(views[MONTH_NIGHTS].sunLongitude);
  });
});
