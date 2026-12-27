import { Body, Observer } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { getSkyChart, type SkyChart } from "@/lib/astronomy/sky-chart.server";
import { getHorizontalPosition, getTonight } from "@/lib/astronomy/tonight.server";
import { resolveCity, type City } from "@/lib/cities";

const MINUTE = 60_000;
const taipei = resolveCity("taipei");
const taipeiEvening = new Date("2026-12-28T20:00:00+08:00");

// 取出路徑中的所有座標；`h0` 只是讓端點畫出圓點，不含座標
function readPathPoints(path: string) {
  return [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => ({
    x: Number(x),
    y: Number(y),
  }));
}

function readStarPoints(chart: SkyChart) {
  return chart.stars.flatMap((group) => readPathPoints(group.path));
}

describe("即時星圖", () => {
  test("chart_uses_current_time_at_night", () => {
    const chart = getSkyChart(taipeiEvening, taipei);
    const orion = chart.constellationLabels.find((label) => label.id === "ori");

    expect(chart.isLive).toBe(true);
    expect(chart.time).toEqual(taipeiEvening);
    expect(orion?.x).toBeLessThan(0);
  });

  test("chart_uses_tonight_during_daytime", () => {
    const chart = getSkyChart(new Date("2026-12-28T12:30:00+08:00"), taipei);
    const { sunset, duskEnd } = getTonight(taipeiEvening, taipei);

    expect(chart.isLive).toBe(false);
    expect(chart.time.getTime()).toBeGreaterThan(sunset!.getTime());
    expect(chart.time.getTime()).toBeLessThan(duskEnd!.getTime());
  });

  test("chart_uses_upcoming_night_in_the_morning", () => {
    const chart = getSkyChart(new Date("2026-12-29T08:00:00+08:00"), taipei);
    const { sunset, duskEnd } = getTonight(new Date("2026-12-29T20:00:00+08:00"), taipei);

    expect(chart.isLive).toBe(false);
    expect(chart.time.getTime()).toBeGreaterThan(sunset!.getTime());
    expect(chart.time.getTime()).toBeLessThan(duskEnd!.getTime());
  });

  test("chart_uses_solar_midnight_without_dark_sky", () => {
    // 北緯 60 度的夏至，太陽最低只到地平線下約 6.5 度
    const city: City = { ...resolveCity("london"), latitude: 60, longitude: 0 };
    const { time, isLive } = getSkyChart(new Date("2027-06-21T12:30:00Z"), city);
    const observer = new Observer(city.latitude, city.longitude, 0);
    const sunAltitudeAt = (offset: number) =>
      getHorizontalPosition(Body.Sun, new Date(time.getTime() + offset), observer).altitude;

    expect(isLive).toBe(false);
    expect(sunAltitudeAt(0)).toBeLessThan(sunAltitudeAt(-30 * MINUTE));
    expect(sunAltitudeAt(0)).toBeLessThan(sunAltitudeAt(30 * MINUTE));
  });

  test("chart_places_polaris_north_at_latitude_altitude", () => {
    const { namedStars } = getSkyChart(taipeiEvening, taipei);
    const polaris = namedStars.find((star) => star.id === "polaris")!;

    // 北極星仰角約等於緯度，與北天極相差不到 1 度
    const poleRadius = 100 * Math.tan(((90 - taipei.latitude) / 2) * (Math.PI / 180));
    expect(Math.abs(polaris.x)).toBeLessThan(1.5);
    expect(Math.abs(polaris.y + poleRadius)).toBeLessThan(1.5);
  });

  test("chart_orders_stars_from_bright_to_dim", () => {
    const { stars } = getSkyChart(taipeiEvening, taipei);
    const magnitudes = stars.map((group) => group.magnitude);

    expect(magnitudes).toEqual([0, 1, 2, 3, 4]);
    expect(readPathPoints(stars[0].path).length).toBeLessThan(readPathPoints(stars[4].path).length);
  });

  test("chart_keeps_all_objects_inside_circle", () => {
    for (const city of [taipei, resolveCity("sydney")]) {
      for (let hour = 0; hour < 24; hour += 3) {
        const now = new Date(Date.UTC(2026, 11, 28, hour));
        const chart = getSkyChart(now, city);
        const stars = readStarPoints(chart);
        const lines = readPathPoints(chart.constellationLines);

        // 確認真的有內容可檢查；任一時刻約有一半的星星在地平線上
        expect(stars.length).toBeGreaterThan(300);
        expect(lines.length).toBeGreaterThan(300);
        expect(chart.constellationLabels.length).toBeGreaterThan(5);
        expect(chart.namedStars.length).toBeGreaterThan(3);

        const points = [
          ...stars,
          ...lines,
          ...chart.constellationLabels,
          ...chart.namedStars,
          ...chart.planets,
          ...(chart.moon ? [chart.moon] : []),
        ];
        const outside = points.filter(({ x, y }) => !(Math.hypot(x, y) <= 100));
        expect(outside).toEqual([]);

        const observer = new Observer(city.latitude, city.longitude, 0);
        const moonAltitude = getHorizontalPosition(Body.Moon, chart.time, observer).altitude;
        expect(chart.moon !== null).toBe(moonAltitude >= 0);
      }
    }
  });
});
