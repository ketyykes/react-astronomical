import { Body, Observer } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { BIRTHDAY_STARS } from "@/lib/astronomy/birthday-stars";
import { getBirthdaySky } from "@/lib/astronomy/birthday.server";
import { getBodyPosition, getPlanetMagnitude, getStarPosition } from "@/lib/astronomy/sky-frame";
import { rotate } from "@/lib/astronomy/sky-geometry";
import { getHorizontalPosition } from "@/lib/astronomy/tonight.server";
import { CITIES, resolveCity } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";
import { placeDirection } from "@/lib/live-sky/view-direction";

import { getBirthNight } from "./birth-night.server";
import {
  dropOverlaps,
  FOCAL,
  getFaintest,
  getHills,
  getPlaneAngle,
  getNightAxes,
  getNightLevel,
} from "./night-scene";

const NOW = new Date("2027-01-02T12:00:00Z");

function getNight(date: string, id = "taipei") {
  const city = resolveCity(id);
  const sky = getBirthdaySky(date, city, NOW);
  return { city, sky, night: getBirthNight(sky, city) };
}

test("night_runs_from_sunset_to_sunrise", () => {
  const { night, city } = getNight("1995-08-17");
  const { frame, chartTime } = night;
  const format = (time: number) => formatTime(new Date(time), "zh-TW", city.timeZone);
  // 中央氣象署：八月中旬的台北約 18:28 日落、05:29 日出
  expect(format(frame.start)).toMatch(/^18:2\d$/);
  expect(format(frame.end)).toMatch(/^05:[23]\d$/);
  expect(format(chartTime)).toBe("21:00");
  for (const time of [frame.start, frame.end]) {
    expect(Math.abs(getBodyPosition(frame, "sun", time).altitude)).toBeLessThan(1.2);
  }
});

test("every_city_has_a_night_in_every_season", () => {
  for (const { id } of CITIES) {
    for (const date of ["1900-01-01", "1968-06-21", "2026-12-21"]) {
      const { night } = getNight(date, id);
      const { frame, chartTime, openingEnd } = night;
      expect(frame.end - frame.start, id).toBeGreaterThan(5 * 3_600_000);
      expect(chartTime, id).toBeGreaterThan(frame.start);
      expect(chartTime, id).toBeLessThan(frame.end);
      // 開場停下時天已經夠黑，看得到星座
      expect(openingEnd, id).toBeGreaterThanOrEqual(chartTime);
      expect(openingEnd, id).toBeLessThan(frame.end);
      const sun = getBodyPosition(frame, "sun", openingEnd);
      expect(getNightLevel(sun.altitude), `${id} ${date}`).toBeGreaterThan(0.6);
      for (const { time, altitude } of night.highlights) {
        expect(altitude, id).toBeGreaterThanOrEqual(10);
        expect(time, id).toBeGreaterThan(frame.start);
        expect(time, id).toBeLessThan(frame.end);
      }
    }
  }
});

test("highlights_match_the_sky", () => {
  const { night, sky, city } = getNight("1995-08-17");
  const ids = night.highlights.map(({ id }) => id);
  expect(ids).toEqual(expect.arrayContaining(sky.planets.map(({ id }) => id)));
  const observer = new Observer(city.latitude, city.longitude, 0);
  const moon = night.highlights.find(({ id }) => id === "moon")!;
  const exact = getHorizontalPosition(Body.Moon, new Date(moon.time), observer);
  expect(moon.altitude).toBeCloseTo(exact.altitude, 0);
  expect(moon.azimuth).toBeCloseTo(exact.azimuth, 0);
  expect(night.highlights.map(({ time }) => time)).toEqual(
    night.highlights.map(({ time }) => time).sort((a, b) => a - b),
  );
});

test("picked_objects_are_bright_enough_to_see", () => {
  for (const { id: city } of CITIES) {
    const { night } = getNight("1995-08-17", city);
    for (const { id, time } of night.highlights) {
      const faintest = getFaintest(getBodyPosition(night.frame, "sun", time).altitude);
      if (id === "star") expect(faintest, city).toBeGreaterThan(night.star.magnitude);
      else if (id !== "moon") {
        expect(faintest, `${city} ${id}`).toBeGreaterThan(
          getPlanetMagnitude(night.frame, id, time),
        );
      }
    }
  }
});

test("hidden_birthday_star_is_not_listed", () => {
  // 軒轅十四在八月下旬與太陽同方向
  const { city, sky } = getNight("1995-08-23");
  const star = BIRTHDAY_STARS.find(({ id }) => id === "regulus")!;
  const night = getBirthNight({ ...sky, star: { ...sky.star, ...star } }, city);
  expect(night.highlights.map(({ id }) => id)).not.toContain("star");
});

test("bright_birthday_star_is_listed_in_twilight", () => {
  // 天狼星天黑不久就落下，但亮到太陽低於地平線 6 度時就看得到
  const { night, sky } = getNight("2017-05-24", "kaohsiung");
  expect(sky.star.id).toBe("sirius");
  expect(night.highlights.map(({ id }) => id)).toContain("star");
});

test("star_is_called_circled_only_when_it_is_in_the_opening_view", () => {
  // 天苑三快天亮才升到最高，晚上 9 點還沒升起
  expect(getNight("1995-08-17").night.isStarInView).toBe(false);
  for (const date of ["1968-06-21", "1990-02-03", "1980-11-20"]) {
    const { night } = getNight(date);
    const { frame, star, chartTime } = night;
    const { altitude } = getStarPosition(frame, star.ra, star.dec, chartTime);
    expect(night.isStarInView, date).toBe(altitude >= 10);
  }
});

test("live_sky_matches_the_still_picture", () => {
  // 1900 年與 J2000 相差一世紀的歲差，兩邊要用同一個矩陣
  const { night } = getNight("1900-01-01");
  const { frame, chartTime, view, star } = night;
  const still = placeDirection(view, getStarPosition(frame, star.ra, star.dec, chartTime), FOCAL)!;
  const [a, d] = [star.ra, star.dec].map((value) => (value * Math.PI) / 180);
  const { x, y, z } = rotate(getNightAxes(view, frame, chartTime), {
    x: Math.cos(d) * Math.cos(a),
    y: Math.cos(d) * Math.sin(a),
    z: Math.sin(d),
  });
  expect((FOCAL * x) / -z).toBeCloseTo(still.x, 6);
  expect((FOCAL * y) / z).toBeCloseTo(still.y, 6);
});

test("stars_appear_as_the_sky_gets_dark", () => {
  const altitudes = [0, -3, -6, -12, -18, -40];
  const faintest = altitudes.map(getFaintest);
  expect(faintest[0]).toBeLessThan(-1.4);
  expect(faintest.at(-1)).toBe(6.5);
  expect([...faintest].sort((a, b) => a - b)).toEqual(faintest);
  expect(getNightLevel(0)).toBe(0);
  expect(getNightLevel(-18)).toBe(1);
});

test("moon_is_lit_from_the_sun", () => {
  const view = { azimuth: 250, altitude: 30 };
  // 太陽剛從西方落下，上弦月在南方偏高：亮面朝右下
  const moon = { azimuth: 230, altitude: 45 };
  const tilt = getPlaneAngle(view, moon, { azimuth: 270, altitude: -5 })!;
  expect(tilt).toBeGreaterThan(20);
  expect(tilt).toBeLessThan(80);
  // 日出前的殘月在東方：亮面朝左下
  const morning = getPlaneAngle(
    { azimuth: 110, altitude: 30 },
    { azimuth: 130, altitude: 40 },
    { azimuth: 90, altitude: -5 },
  )!;
  expect(morning).toBeGreaterThan(100);
  expect(morning).toBeLessThan(170);
  expect(getPlaneAngle({ azimuth: 50, altitude: 30 }, moon, { azimuth: 270, altitude: -5 })).toBe(
    null,
  );
});

test("crowded_names_move_to_the_other_side", () => {
  const items = [
    { text: "木星", x: 0, y: 2 },
    { text: "土星", x: 2, y: 2, otherY: -8 },
    { text: "火星", x: 1, y: 2, otherY: -8 },
  ];
  expect(dropOverlaps(items).map(({ text, y }) => [text, y])).toEqual([
    ["木星", 2],
    ["土星", -8],
  ]);
});

test("names_do_not_overlap", () => {
  const items = [
    { text: "織女星", x: 0, y: 0 },
    { text: "天琴座", x: 5, y: 2 },
    { text: "天鵝座", x: 30, y: 2 },
    { text: "天鷹座", x: 0, y: 12 },
  ];
  expect(dropOverlaps(items).map(({ text }) => text)).toEqual(["織女星", "天鵝座", "天鷹座"]);
});

test("hills_join_after_a_full_turn", () => {
  expect(getHills({ azimuth: 0, altitude: 30 })).toBe(getHills({ azimuth: 360, altitude: 30 }));
  expect(getHills({ azimuth: 0, altitude: 30 })).not.toMatch(/NaN|null/);
});
