import { Body, Observer } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import type { IssOrbit } from "@/lib/astronomy/iss-orbit.server";
import { getIssPasses, getPassTrack, type IssPassPoint } from "@/lib/astronomy/iss-passes.server";
import {
  getChartTrack,
  getSkyChart,
  getSkyChartAt,
  type SkyChart,
} from "@/lib/astronomy/sky-chart.server";
import { getHorizontalPosition, getTonight } from "@/lib/astronomy/tonight.server";
import { resolveCity } from "@/lib/cities";

const taipei = resolveCity("taipei");
const taipeiEvening = new Date("2026-12-28T20:00:00+08:00");

// 2026-12-27 取自 wheretheiss.at 的真實根數；接下來 7 天同時有最高點在途中與最高點即終點的過境
const orbit: IssOrbit = {
  line1: "1 25544U 98067A   26360.66968306  .00005637  00000+0  10664-3 0  9991",
  line2: "2 25544  51.6322  67.3895 0006565 170.3643 189.7473 15.50007816601598",
  epoch: new Date("2026-12-26T16:04:21Z"),
};

// 不經過實作的向量換算，直接由仰角與方位角求星圖座標：北在上、東在左
function getExpectedPoint({ altitude, azimuth }: IssPassPoint) {
  const radius = 100 * Math.tan(((90 - altitude) / 2) * (Math.PI / 180));
  const angle = azimuth * (Math.PI / 180);
  return { x: -radius * Math.sin(angle), y: -radius * Math.cos(angle) };
}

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

  test("chart_at_given_time_ignores_twilight", () => {
    // 太陽仍在地平線下不到 6 度：即時星圖會改畫稍晚的時刻，指定時刻的星圖不會
    const time = new Date("2026-12-28T17:30:00+08:00");

    expect(getSkyChart(time, taipei).time).not.toEqual(time);
    expect(getSkyChartAt(time, taipei).time).toEqual(time);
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

  test("pass_track_stays_inside_chart", () => {
    const passes = getIssPasses(new Date("2027-01-02T00:00:00Z"), taipei, orbit);
    const tracks = passes.map((pass) => ({
      pass,
      track: getChartTrack(getPassTrack(pass, taipei, orbit), pass.peak),
    }));
    expect(tracks.length).toBeGreaterThan(3);

    for (const { pass, track } of tracks) {
      const outside = track.points.filter(({ x, y }) => !(Math.hypot(x, y) <= 100));
      expect(outside).toEqual([]);

      // 座標取到小數一位，因此容許 0.1 的誤差
      const { start, peak, end } = pass;
      const nearest = [start, peak, end].map((point) => {
        const expected = getExpectedPoint(point);
        return Math.min(
          ...track.points.map(({ x, y }) => Math.hypot(x - expected.x, y - expected.y)),
        );
      });
      expect(Math.max(...nearest)).toBeLessThan(0.15);
      expect(track.start).toEqual({ ...track.points[0], time: start.time });
      expect(track.end).toEqual({ ...track.points.at(-1), time: end.time });
    }

    // 最高點與起點或終點重疊時不另外標示
    const peaks = tracks.map(({ track }) => track.peak);
    expect(peaks).toContain(null);
    expect(peaks.some((peak) => peak !== null)).toBe(true);
  });

  test("peak_near_track_end_is_merged_with_arrow", () => {
    // 星圖上最高點與一端相距約 8，與另一端相距很遠
    const far = { time: new Date("2027-01-06T10:30:00Z"), altitude: 10, azimuth: 270 };
    const peak = { time: new Date("2027-01-06T10:33:00Z"), altitude: 40, azimuth: 0 };
    const near = { time: new Date("2027-01-06T10:34:00Z"), altitude: 39, azimuth: 10 };

    // 終點的箭頭會蓋住最高點的圓點
    expect(getChartTrack([far, peak, near], peak).peak).toBeNull();

    // 起點只是圓點，同樣的距離不會重疊
    const start = { ...near, time: new Date("2027-01-06T10:32:00Z") };
    const end = { ...far, time: new Date("2027-01-06T10:36:00Z") };
    expect(getChartTrack([start, peak, end], peak).peak).toMatchObject({ time: peak.time });
  });
});
