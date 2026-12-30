import {
  Body,
  Equator,
  Horizon,
  Observer,
  SearchAltitude,
  SearchHourAngle,
  SearchRiseSet,
} from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { getPlanetNight } from "@/lib/astronomy/planets.server";
import { getStargazingTonight } from "@/lib/astronomy/stargazing.server";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import { CITIES, type CityId, resolveCity } from "@/lib/cities";
import { formatTime, getWallClock } from "@/lib/format-time";

import { getNoonExtremes, getSunDay, getSunPosition, getSunYear, type SunDay } from "./sun-times";

const MINUTE = 60_000;
const DAY = 86_400_000;
const SIDES = ["morning", "evening"] as const;
const LEVELS = ["astronomical", "nautical", "civil", "blue", "horizon", "golden"] as const;

function getDates(years: number[], step: number) {
  return years.flatMap((year) =>
    Array.from({ length: Math.floor(365 / step) }, (_, index) =>
      new Date(Date.UTC(year, 0, 2 + index * step)).toISOString().slice(0, 10),
    ),
  );
}

describe("一天的時刻", () => {
  // 美國海軍天文台的 API（aa.usno.navy.mil/api/rstt/oneday）：民用曙光、日出、過中天、日落、民用暮光結束
  test.each([
    ["taipei", "2027-01-01", "06:14 06:39 11:57 17:15 17:40"],
    ["taipei", "2027-03-20", "05:36 05:58 12:01 18:05 18:27"],
    ["taipei", "2027-06-21", "04:39 05:05 11:55 18:46 19:12"],
    ["taipei", "2027-11-30", "05:56 06:21 11:42 17:04 17:28"],
    ["taipei", "1950-05-02", "05:54 06:18 12:51 19:24 19:48"],
    ["singapore", "2027-02-12", "06:56 07:17 13:19 19:21 19:42"],
    ["sydney", "2027-06-21", "06:32 07:00 11:57 16:54 17:21"],
    ["sydney", "2027-12-22", "05:12 05:41 12:53 20:06 20:35"],
    ["london", "2027-06-21", "03:55 04:43 13:02 21:21 22:09"],
    ["london", "2027-12-22", "07:24 08:04 11:59 15:54 16:34"],
    ["new-york", "2060-10-10", "06:35 07:03 12:43 18:22 18:50"],
  ])("sun_times_match_usno %s %s", (cityId, date, expected) => {
    const city = resolveCity(cityId);
    const { morning, noon, evening } = getSunDay(date, city);
    const times = [morning.civil!, morning.horizon, noon, evening.horizon, evening.civil!];

    expect(times.every((time) => time % MINUTE === 0)).toBe(true);
    // 台灣在 1950 年 5 月實施日光節約時間，當地是 UTC+9
    expect(times.map((time) => formatTime(new Date(time), "en", city.timeZone)).join(" ")).toBe(
      expected,
    );
  });

  test("sun_times_match_astronomy_engine", () => {
    const altitudes = { astronomical: -18, nautical: -12, civil: -6, blue: -4, golden: 6 };
    // 計算結果已四捨五入到分，因此容許半分鐘再加 2 秒
    const tolerance = 32_000;

    for (const city of CITIES) {
      const observer = new Observer(city.latitude, city.longitude, 0);
      for (const date of getDates([1900, 1930, 1960, 1990, 2027, 2060, 2100], 23)) {
        const day = getSunDay(date, city);
        const label = `${city.id} ${date}`;
        const start = new Date(day.noon - DAY / 2);
        const noon = new Date(day.noon);

        const transit = SearchHourAngle(Body.Sun, observer, 0, new Date(day.noon - DAY / 4));
        expect(Math.abs(day.noon - transit.time.date.getTime()), label).toBeLessThan(tolerance);
        const { ra, dec } = Equator(Body.Sun, transit.time.date, observer, true, true);
        const highest = Horizon(transit.time.date, observer, ra, dec).altitude;
        expect(Math.abs(day.noonAltitude - highest), label).toBeLessThan(0.01);

        const sunrise = SearchRiseSet(Body.Sun, observer, 1, start, 1)!.date;
        const sunset = SearchRiseSet(Body.Sun, observer, -1, noon, 1)!.date;
        expect(Math.abs(day.morning.horizon - sunrise.getTime()), label).toBeLessThan(tolerance);
        expect(Math.abs(day.evening.horizon - sunset.getTime()), label).toBeLessThan(tolerance);
        expect(Math.abs(day.daylight - (sunset.getTime() - sunrise.getTime())), label).toBeLessThan(
          4000,
        );

        for (const [level, altitude] of Object.entries(altitudes)) {
          const key = level as keyof typeof altitudes;
          const rising = SearchAltitude(Body.Sun, observer, 1, start, 0.5, altitude)?.date;
          const setting = SearchAltitude(Body.Sun, observer, -1, noon, 0.5, altitude)?.date;
          for (const [actual, reference] of [
            [day.morning[key], rising],
            [day.evening[key], setting],
          ] as const) {
            if (actual === null || !reference) {
              expect(actual === null, `${label} ${level}`).toBe(!reference);
              continue;
            }
            expect(Math.abs(actual - reference.getTime()), `${label} ${level}`).toBeLessThan(
              tolerance,
            );
          }
        }
      }
    }
  });

  test("sun_position_matches_astronomy_engine", () => {
    for (const city of CITIES) {
      const observer = new Observer(city.latitude, city.longitude, 0);
      for (const time of [Date.UTC(1900, 5, 1, 3), Date.UTC(2027, 0, 1, 1), Date.UTC(2100, 9, 9)]) {
        const date = new Date(time);
        const { ra, dec } = Equator(Body.Sun, date, observer, true, true);
        const expected = Horizon(date, observer, ra, dec);
        const actual = getSunPosition(time, city);

        expect(actual.altitude, city.id).toBeCloseTo(expected.altitude, 1);
        expect(actual.azimuth, city.id).toBeCloseTo(expected.azimuth, 1);
      }
    }
  });

  test("phases_are_contiguous", () => {
    for (const city of CITIES) {
      for (const date of getDates([2027], 11)) {
        const { morning, evening } = getSunDay(date, city);
        const rising = LEVELS.map((level) => morning[level]).filter((time) => time !== null);
        const setting = [...LEVELS]
          .reverse()
          .map((level) => evening[level])
          .filter((time) => time !== null);

        for (const times of [rising, setting]) {
          expect(times, `${city.id} ${date}`).toEqual([...times].sort((a, b) => a - b));
        }
        // 日出與日落都在黃金時刻（-4 到 6 度）之內
        expect(morning.blue!).toBeLessThan(morning.horizon);
        expect(morning.horizon).toBeLessThan(morning.golden!);
        expect(evening.golden!).toBeLessThan(evening.horizon);
        expect(evening.horizon).toBeLessThan(evening.blue!);
      }
    }
  });

  test("summer_night_without_darkness", () => {
    const { morning, evening } = getSunDay("2027-06-21", resolveCity("london"));

    expect(morning.astronomical).toBeNull();
    expect(evening.astronomical).toBeNull();
    expect(morning.nautical).not.toBeNull();
  });
});

describe("一整年", () => {
  // 以 Astronomy Engine 逐日計算 2027 年的結果；日期是當地日期，時刻是當時的時鐘
  test.each([
    [
      "taipei",
      "06-09 05:03",
      "01-14 06:41",
      "11-30 17:04",
      "07-03 18:48",
      "12-22 635",
      "06-21 822",
    ],
    [
      "sydney",
      "10-02 05:32",
      "04-03 07:08",
      "06-12 16:53",
      "01-07 20:10",
      "06-22 594",
      "12-22 865",
    ],
    [
      "london",
      "06-17 04:43",
      "12-31 08:06",
      "12-13 15:51",
      "06-25 21:22",
      "12-22 470",
      "06-21 998",
    ],
  ])("year_extremes_match_reference %s", (cityId, ...expected) => {
    const city = resolveCity(cityId);
    const { extremes } = getSunYear(2027, city);
    const format = (day: SunDay, time: number) =>
      `${day.date.slice(5)} ${formatTime(new Date(time), "en", city.timeZone)}`;
    const formatLength = (day: SunDay) =>
      `${day.date.slice(5)} ${Math.round(day.daylight / MINUTE)}`;

    expect([
      format(extremes.earliestSunrise, extremes.earliestSunrise.morning.horizon),
      format(extremes.latestSunrise, extremes.latestSunrise.morning.horizon),
      format(extremes.earliestSunset, extremes.earliestSunset.evening.horizon),
      format(extremes.latestSunset, extremes.latestSunset.evening.horizon),
      formatLength(extremes.shortestDay),
      formatLength(extremes.longestDay),
    ]).toEqual(expected);
  });

  test("clock_jumps_with_daylight_saving", () => {
    const { days } = getSunYear(2027, resolveCity("london"));
    const getClock = (date: string) => days.find((day) => day.date === date)!.sunrise;

    expect(days).toHaveLength(365);
    expect(getClock("2027-03-28") - getClock("2027-03-27")).toBeGreaterThan(55);
    expect(getClock("2027-10-31") - getClock("2027-10-30")).toBeLessThan(-55);
  });

  test("year_matches_each_day", () => {
    for (const cityId of ["taipei", "london", "sydney"] as const) {
      const city = resolveCity(cityId);
      for (const { date, darkEnd, sunrise, sunset, darkStart } of getSunYear(2027, city).days) {
        const { morning, evening } = getSunDay(date, city);
        for (const [minute, time] of [
          [darkEnd, morning.astronomical],
          [sunrise, morning.horizon],
          [sunset, evening.horizon],
          [darkStart, evening.astronomical],
        ]) {
          const expected = time && (getWallClock(time, city.timeZone) - Date.parse(date)) / MINUTE;
          expect(minute && Math.round(minute), `${cityId} ${date}`).toBe(expected);
        }
      }
    }
  });

  test("clock_changes_are_found_in_every_year", () => {
    const hasClockChange = (year: number, cityId: CityId) =>
      getSunYear(year, resolveCity(cityId)).hasClockChange;

    // 早年不一定在春天與秋天調整，例如倫敦 1971 年到 10 月 31 日才結束夏令時間
    for (const [year, cityId] of [
      [1971, "london"],
      [1971, "sydney"],
      [1945, "hong-kong"],
      [1974, "hong-kong"],
    ] as const) {
      expect(hasClockChange(year, cityId), `${cityId} ${year}`).toBe(true);
    }
    expect(hasClockChange(1970, "london")).toBe(false);
    expect(hasClockChange(2027, "hong-kong")).toBe(false);
  });

  test("year_covers_leap_days", () => {
    expect(getSunYear(2028, resolveCity("taipei")).days).toHaveLength(366);
    expect(getSunYear(2100, resolveCity("taipei")).days.at(-1)!.date).toBe("2100-12-31");
  });
});

test("short_darkness_around_midnight_is_kept", () => {
  // 倫敦的夏天，天色剛好會全黑的頭尾幾天；時刻以 Astronomy Engine 核對
  const london = resolveCity("london");
  const formatUtc = (time: number | null) => time && new Date(time).toISOString().slice(0, 16);

  expect(formatUtc(getSunDay("2028-07-20", london).evening.astronomical)).toBe("2028-07-20T23:51");
  expect(formatUtc(getSunDay("2028-07-21", london).morning.astronomical)).toBe("2028-07-21T00:24");
  expect(getSunDay("2028-07-18", london).evening.astronomical).toBeNull();
});

test("sun_day_uses_the_local_date", () => {
  for (const city of CITIES) {
    for (const date of getDates([1900, 2027, 2100], 61)) {
      const day = getSunDay(date, city);
      for (const side of SIDES) {
        const wallDate = new Date(getWallClock(day[side].horizon, city.timeZone));
        expect(wallDate.toISOString().slice(0, 10), `${city.id} ${side}`).toBe(date);
      }
    }
  }
});

test("sun_page_matches_other_pages", { timeout: 30_000 }, () => {
  let count = 0;
  let different = 0;
  for (const city of CITIES) {
    for (const date of getDates([2026, 2027, 2028], 19)) {
      const day = getSunDay(date, city);
      const nextDay = getSunDay(addDays(date, 1), city);
      // 當地正午之後就是這一晚
      const now = new Date(day.noon + 60 * MINUTE);
      const tonight = getTonight(now, city);
      const night = getPlanetNight(now, city);
      const { dark } = getStargazingTonight(now, city, null);

      for (const [other, time] of [
        [tonight.sunset, day.evening.horizon],
        [tonight.duskEnd, day.evening.astronomical],
        [tonight.dawnStart, nextDay.morning.astronomical],
        [tonight.sunrise, nextDay.morning.horizon],
        [night.sunset, day.evening.horizon],
        [night.darkStart, day.evening.civil],
        [night.darkEnd, nextDay.morning.civil],
        [dark.start, day.evening.nautical],
        [dark.end, nextDay.morning.nautical],
      ] as const) {
        const difference = Math.abs((other?.getTime() ?? 0) - (time ?? 0));
        expect(difference, `${city.id} ${date}`).toBeLessThanOrEqual(MINUTE);
        count += 1;
        if (difference > 0) different += 1;
      }
    }
  }
  // 兩種算法最多差約 1 秒，只有剛好在進位邊緣時才會不同
  expect(different / count).toBeLessThan(0.01);
});

describe("正午的影子", () => {
  const format = ({ date, noon, noonAltitude }: SunDay, timeZone: string) =>
    `${date.slice(5)} ${formatTime(new Date(noon), "en", timeZone)} ${noonAltitude.toFixed(1)}`;

  // 以 Astronomy Engine 找每天過中天的時刻與仰角；南北回歸線之間，太陽一年經過頭頂兩次
  test.each([
    ["taipei", ["06-21 11:55 88.4"], "12-22 11:52 41.5"],
    ["penghu", ["06-21 12:03 89.9"], "12-22 12:00 43.0"],
    ["tainan", ["06-10 11:59 90.0", "07-03 12:03 90.0"], "12-22 11:57 43.6"],
    ["kaohsiung", ["06-06 11:57 90.0", "07-07 12:04 90.0"], "12-22 11:57 43.9"],
    ["hong-kong", ["06-03 12:21 90.0", "07-10 12:29 89.9"], "12-22 12:22 44.2"],
    ["singapore", ["03-24 13:11 90.0", "09-20 12:58 89.8"], "12-22 13:03 65.2"],
    ["sydney", ["12-22 12:53 79.6"], "06-22 11:57 32.7"],
    ["london", ["06-21 13:02 61.9"], "12-22 11:59 15.1"],
  ] as const)("noon_extremes_match_reference %s", (cityId, highest, lowest) => {
    const city = resolveCity(cityId);
    const noons = getNoonExtremes(2027, city);
    expect(noons.highest.map((day) => format(day, city.timeZone))).toEqual(highest);
    expect(format(noons.lowest, city.timeZone)).toBe(lowest);
  });

  // 香港天文台每年的太陽周年路徑圖：最接近香港天頂的兩天。
  // 以天文台的位置計算；2028 年 6 月 2 日與 3 日幾乎一樣近，用市區的位置會是 3 日
  test.each([
    [2025, "2025-06-03", "2025-07-09"],
    [2028, "2028-06-02", "2028-07-09"],
  ])("overhead_dates_match_hong_kong_observatory %i", (year, ...expected) => {
    const observatory = { latitude: 22.302, longitude: 114.174 };
    expect(getNoonExtremes(year, observatory).highest.map(({ date }) => date)).toEqual(expected);
  });
});
