import {
  Body,
  GeoVector,
  Illumination,
  KM_PER_AU,
  MoonPhase,
  Observer,
  SearchRiseSet,
} from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { createMoonTrack, getMoonPhase, getMoonTimes } from "./moon-times.server";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

test("moon_times_match_almanac", () => {
  // 臺北市立天文科學教育館《2027 天文年鑑》月球升沒時刻表，地點是天文館；沒有的寫 --:--
  const place = { latitude: 25 + 5 / 60 + 44 / 3600, longitude: 121 + 31 / 60 + 5 / 3600 };
  const rows = `
    01-01 00:47 06:34 12:15
    01-16 11:24 18:08 --:--
    01-22 17:17 --:-- 06:19
    01-29 --:-- 05:15 10:50
    02-06 06:14 11:47 17:23
    02-14 10:46 17:48 --:--
    02-21 18:16 --:-- 06:22
    03-08 05:52 11:52 17:56
    03-22 18:01 --:-- 05:29
    04-07 05:27 11:57 18:34
    04-20 17:47 23:32 04:36
    05-06 04:37 11:28 18:24
    05-20 18:35 23:56 04:29
    06-05 04:59 12:12 19:26
    06-19 19:12 --:-- 04:51
    07-04 04:51 12:02 19:09
    07-18 18:38 --:-- 04:34
    08-02 04:49 11:46 18:35
    08-17 18:24 --:-- 05:11
    09-01 05:50 12:13 18:28
    09-15 17:27 23:31 04:49
    09-16 17:57 --:-- 05:41
    10-15 17:01 23:36 05:20`;
  for (const row of rows.trim().split("\n")) {
    const [date, ...expected] = row.trim().split(" ");
    const start = Date.parse(`2027-${date}T00:00:00+08:00`);
    const { rise, transit, set } = getMoonTimes(start, start + DAY, place);
    for (const [index, time] of [rise, transit, set].entries()) {
      const label = `${date} ${["月出", "中天", "月落"][index]}`;
      if (expected[index] === "--:--" || time === null) {
        expect(time === null ? "--:--" : time, label).toBe(expected[index]);
        continue;
      }
      const reference = Date.parse(`2027-${date}T${expected[index]}:00+08:00`);
      expect(Math.abs(time - reference), label).toBeLessThanOrEqual(MINUTE);
    }
  }
});

test("moon_phase_matches_engine", () => {
  // 1900 到 2100 年，和站上其他頁面使用的 Astronomy Engine 比對
  for (let day = 0; day < 73_400; day += 487.3) {
    const time = new Date(Date.UTC(1900, 0, 1) + day * DAY);
    const { phaseAngle, illumination, distanceKm } = getMoonPhase(time.getTime());
    const label = time.toISOString();
    const difference = ((phaseAngle - MoonPhase(time) + 540) % 360) - 180;
    expect(Math.abs(difference), label).toBeLessThan(0.03);
    expect(illumination, label).toBeCloseTo(Illumination(Body.Moon, time).phase_fraction, 3);
    const distance = GeoVector(Body.Moon, time, false).Length() * KM_PER_AU;
    expect(Math.abs(distanceKm - distance), label).toBeLessThan(30);
  }
});

test("moon_times_match_engine_in_every_hemisphere", () => {
  const places = [
    { latitude: 25.03, longitude: 121.56 },
    { latitude: 51.51, longitude: -0.13 },
    { latitude: -33.87, longitude: 151.21 },
    { latitude: 1.35, longitude: 103.82 },
  ];
  for (let index = 0; index < 160; index += 1) {
    const place = places[index % places.length];
    const start = Date.UTC(1900, 0, 1) + ((index * 7919) % 73_400) * DAY;
    const { rise, set } = getMoonTimes(start, start + DAY, place);
    const observer = new Observer(place.latitude, place.longitude, 0);
    for (const [direction, time] of [
      [1, rise],
      [-1, set],
    ] as const) {
      const found = SearchRiseSet(Body.Moon, observer, direction, new Date(start), 1);
      const label = `${new Date(start).toISOString()} ${direction}`;
      expect(time === null, label).toBe(found === null);
      if (time !== null) {
        expect(Math.abs(time - found!.date.getTime()), label).toBeLessThan(MINUTE);
      }
    }
  }
});

test("moon_track_can_be_shared_between_days", () => {
  // 整個月共用同一份位置，結果和每天各算一次相同
  const place = { latitude: 25.03, longitude: 121.56 };
  const start = Date.parse("2027-09-01T00:00:00+08:00");
  const end = start + 30 * DAY;
  const track = createMoonTrack(start, end);
  for (let day = 0; day < 30; day += 1) {
    const from = start + day * DAY;
    const times = getMoonTimes(from, from + DAY, place, track);
    expect(times).toEqual(getMoonTimes(from, from + DAY, place));
    // 從別的時刻開始找，也是同一分鐘
    if (times.rise) {
      expect(getMoonTimes(times.rise - 1234 * 567, end, place, track).rise).toBe(times.rise);
    }
  }
});
