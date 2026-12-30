import {
  Observer,
  RotateVector,
  Rotation_EQJ_HOR,
  Spherical,
  VectorFromSphere,
} from "astronomy-engine";
import { MakeTime } from "astronomy-engine";
import { Body } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { getSkyChartAt } from "@/lib/astronomy/sky-chart.server";
import {
  drawSky,
  getBodyPosition,
  getStarPosition,
  type StarData,
} from "@/lib/astronomy/sky-frame";
import { createSkyFrame } from "@/lib/astronomy/sky-frame.server";
import starData from "@/lib/astronomy/star-data.json";
import { getHorizontalPosition, PLANETS } from "@/lib/astronomy/tonight.server";
import { resolveCity } from "@/lib/cities";

const HOUR = 3_600_000;
const DEGREE = Math.PI / 180;
const CITIES = ["taipei", "london", "sydney", "singapore"].map(resolveCity);
const STARTS = [
  "1900-01-01T04:00:00Z",
  "1968-07-04T12:00:00Z",
  "2027-01-01T04:00:00Z",
  "2100-12-30T03:00:00Z",
];

test("browser_sky_matches_server", () => {
  for (const city of CITIES) {
    const observer = new Observer(city.latitude, city.longitude, 0);
    for (const start of STARTS) {
      const from = Date.parse(start);
      const frame = createSkyFrame(from, from + 24 * HOUR, city);
      for (let hour = 0; hour <= 24; hour += 2.3) {
        const time = from + hour * HOUR;
        const label = `${city.id} ${new Date(time).toISOString()}`;

        // 太陽系天體的仰角與方位，和直接計算的比較
        for (const [id, body] of [
          ["sun", Body.Sun],
          ["moon", Body.Moon],
          ...PLANETS.map(({ id, body }) => [id, body] as const),
        ] as const) {
          const actual = getBodyPosition(frame, id, time);
          const expected = getHorizontalPosition(body, new Date(time), observer);
          expect(Math.abs(actual.altitude - expected.altitude), `${label} ${id}`).toBeLessThan(
            0.02,
          );
          // 接近天頂時方位角變化很快，以實際的角距離比較
          const turn = Math.abs(((actual.azimuth - expected.azimuth + 540) % 360) - 180);
          expect(turn * Math.cos(expected.altitude * DEGREE), `${label} ${id}`).toBeLessThan(0.02);
        }

        const rotation = Rotation_EQJ_HOR(MakeTime(new Date(time)), observer);
        for (const [id, ra, dec] of starData.namedStars as [string, number, number][]) {
          const { z } = RotateVector(
            rotation,
            VectorFromSphere(new Spherical(dec, ra, 1), MakeTime(new Date(time))),
          );
          const { altitude } = getStarPosition(frame, ra, dec, time);
          expect(Math.abs(altitude - Math.asin(z) / DEGREE), `${label} ${id}`).toBeLessThan(0.001);
        }
      }
    }
  }
});

test("chart_from_frame_matches_the_home_chart", () => {
  // 首頁的星圖由伺服器直接計算，同一時刻兩張圖要一樣；座標取到小數一位，最多差一格
  const [taipei] = CITIES;
  const from = Date.parse("2027-01-01T04:00:00Z");
  const frame = createSkyFrame(from, from + 24 * HOUR, taipei);
  const time = Date.parse("2027-01-01T13:00:00Z");
  const actual = drawSky(starData as unknown as StarData, frame, time);
  const expected = getSkyChartAt(new Date(time), taipei);

  expect(actual.planets.map(({ id }) => id)).toEqual(expected.planets.map(({ id }) => id));
  expect(actual.moon === null).toBe(expected.moon === null);
  const readNumbers = (chart: typeof actual) =>
    [
      ...chart.stars.map(({ path }) => path),
      chart.constellationLines,
      ...[...chart.planets, ...chart.namedStars, ...chart.constellationLabels].map(
        ({ x, y }) => `${x} ${y}`,
      ),
    ]
      .join(" ")
      .match(/-?\d+(\.\d+)?/g)!
      .map(Number);
  const [numbers, references] = [readNumbers(actual), readNumbers(expected)];
  expect(numbers).toHaveLength(references.length);
  for (const [index, value] of numbers.entries()) {
    expect(Math.abs(value - references[index])).toBeLessThan(0.11);
  }
});
