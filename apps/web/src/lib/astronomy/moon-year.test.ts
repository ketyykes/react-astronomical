import { expect, test } from "vite-plus/test";

import { getLunarFestival, toLunarDate } from "@/lib/astronomy/lunar-calendar";
import { getMoonYear } from "@/lib/astronomy/moon-year.server";
import { FIRST_MOON_YEAR, LAST_MOON_YEAR, parseMoonYear } from "@/lib/astronomy/moon-years";
import { getMoonNight, getQuarters } from "@/lib/astronomy/moon.server";
import { addDays } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { getLocalDate, toLocalIso } from "@/lib/format-time";

const taipei = resolveCity("taipei");
const london = resolveCity("london");
const YEARS = Array.from(
  { length: LAST_MOON_YEAR - FIRST_MOON_YEAR + 1 },
  (_, index) => FIRST_MOON_YEAR + index,
);

test("year_lists_every_full_moon", () => {
  const { fullMoons, newMoons, largest, smallest, midAutumn } = getMoonYear(2027, taipei);
  expect(fullMoons.map(({ date }) => date)).toEqual([
    "2027-01-22",
    "2027-02-21",
    "2027-03-22",
    "2027-04-21",
    "2027-05-20",
    "2027-06-19",
    "2027-07-18",
    "2027-08-17",
    "2027-09-16",
    "2027-10-15",
    "2027-11-14",
    "2027-12-14",
  ]);
  expect(newMoons).toHaveLength(13);

  // 天文館年鑑：最大 1 月 22 日 357,644 公里，最小 7 月 18 日 405,979 公里
  expect(largest.date).toBe("2027-01-22");
  expect(Math.abs(largest.distanceKm - 357_644)).toBeLessThan(50);
  expect(smallest.date).toBe("2027-07-18");
  expect(Math.abs(smallest.distanceKm - 405_979)).toBeLessThan(50);

  expect(midAutumn.date).toBe("2027-09-15");
  expect(toLocalIso(midAutumn.fullMoon.time, "Asia/Taipei")).toMatch(/^2027-09-16T07:03/);
  expect(midAutumn.fullMoon.lunar).toMatchObject({ month: 8, day: 16 });
});

test("year_marks_eclipses", () => {
  const { fullMoons, newMoons } = getMoonYear(2028, taipei);
  const lunar = fullMoons.flatMap(({ eclipse }) => eclipse?.slug ?? []);
  const solar = newMoons.flatMap(({ eclipse }) => eclipse?.slug ?? []);
  // 2028 年的日月食（世界時）：1/12 月偏食、1/26 日環食、7/6 月偏食、7/22 日全食、12/31 月全食
  expect(lunar).toEqual([
    expect.stringMatching(/lunar-eclipse-2028-01-1[12]$/),
    expect.stringMatching(/lunar-eclipse-2028-07-06$/),
  ]);
  expect(solar).toEqual([
    expect.stringMatching(/solar-eclipse-2028-01-26$/),
    expect.stringMatching(/solar-eclipse-2028-07-2[12]$/),
  ]);
  // 跨年的那一次依城市當地日期：台北已經是 2029 年元旦
  expect(getMoonYear(2028, london).fullMoons.at(-1)!.eclipse?.slug).toMatch(/2028-12-31$/);
  expect(getMoonYear(2029, taipei).fullMoons[0]).toMatchObject({ date: "2029-01-01" });
});

test("supermoons_match_published_list", () => {
  // Fred Espenak 的清單，滿月時在該圈軌道近地點 90% 以內（世界時日期）
  // http://www.astropixels.com/ephemeris/moon/fullperigee2001.html
  const published = `
    2026-01-03 2026-11-24 2026-12-24 2027-01-22 2027-02-20 2028-01-12 2028-02-10 2028-03-11
    2028-04-09 2029-01-30 2029-02-28 2029-03-30 2029-04-28 2029-05-27 2030-03-19 2030-04-18
    2030-05-17 2030-06-15 2030-07-15 2031-05-07 2031-06-05 2031-07-04 2031-08-03 2031-09-01
    2032-06-23 2032-07-22 2032-08-21 2032-09-19 2032-10-18 2033-08-10 2033-09-09 2033-10-08
    2033-11-06 2033-12-06 2034-09-28 2034-10-27 2034-11-25 2034-12-25 2035-01-23 2035-11-15
    2035-12-15 2036-01-13 2036-02-11 2036-03-12 2037-01-02 2037-01-31 2037-03-02 2037-03-31
    2037-04-29 2038-02-19 2038-03-21 2038-04-19 2038-05-18 2039-04-09 2039-05-08 2039-06-06
    2039-07-06 2040-05-26 2040-06-24 2040-07-24 2040-08-22 2041-07-13 2041-08-12 2041-09-10
    2041-10-09 2042-08-31 2042-09-29 2042-10-28 2042-11-27 2043-10-18 2043-11-16 2043-12-16
    2044-01-14 2044-12-04 2045-01-03 2045-02-01 2045-03-03 2046-01-22 2046-02-20 2046-03-22
    2046-04-20 2047-02-10 2047-03-12 2047-04-10 2047-05-09 2047-06-08 2048-03-30 2048-04-28
    2048-05-27 2048-06-26 2048-07-25 2049-05-17 2049-06-15 2049-07-15 2049-08-13 2049-09-11
    2050-07-04 2050-08-03 2050-09-01 2050-09-30 2050-10-30`
    .trim()
    .split(/\s+/);
  const ours = YEARS.flatMap((year) =>
    getMoonYear(year, london).fullMoons.flatMap(({ time, isSuper }) =>
      isSuper ? time.toISOString().slice(0, 10) : [],
    ),
  );
  expect(ours).toEqual(published);
});

test("every_year_is_complete", () => {
  for (const year of YEARS) {
    for (const city of [taipei, london, resolveCity("los-angeles")]) {
      const { fullMoons, newMoons, midAutumn } = getMoonYear(year, city);
      const label = `${year} ${city.id}`;
      expect([12, 13], label).toContain(fullMoons.length);
      expect([12, 13], label).toContain(newMoons.length);
      for (const { distanceKm } of fullMoons) {
        expect(distanceKm > 356_000 && distanceKm < 407_000, label).toBe(true);
      }
      expect(getLunarFestival(toLunarDate(midAutumn.date)), label).toBe("midAutumn");
      const days = Math.abs(midAutumn.fullMoon.time.getTime() - Date.parse(midAutumn.date));
      expect(days / 86_400_000, label).toBeLessThan(3);
    }
  }
  expect(parseMoonYear("2027")).toBe(2027);
  for (const value of ["2025", "2051", "abc", "02027", undefined]) {
    expect(parseMoonYear(value)).toBeNull();
  }
});

test("mid_autumn_statistics_are_current", () => {
  // 常見問題引用的數字：1900 到 2100 年，離中秋最近的滿月落在農曆八月十五、十六、十七各有幾年（台灣時間）
  const counts: Record<number, number> = {};
  for (const { name, time } of getQuarters(new Date("1900-01-01T00:00:00+08:00"))) {
    const date = getLocalDate(time, "Asia/Taipei");
    if (date > "2100-12-31") break;
    const { month, day, isLeap } = toLunarDate(date);
    if (name === "full" && month === 8 && !isLeap) counts[day] = (counts[day] ?? 0) + 1;
  }
  expect(counts).toEqual({ 15: 76, 16: 97, 17: 28 });

  // 從新月到滿月 13.9 到 15.6 天
  const waxing: number[] = [];
  let newMoon = 0;
  for (const { name, time } of getQuarters(new Date("1900-01-01T00:00:00Z"))) {
    if (name === "new") newMoon = time.getTime();
    if (name === "full" && newMoon) waxing.push((time.getTime() - newMoon) / 86_400_000);
  }
  expect(Math.min(...waxing)).toBeCloseTo(13.9, 1);
  expect(Math.max(...waxing)).toBeCloseTo(15.6, 1);

  // 中秋節晚上 9 點，月面至少有 96% 被照亮
  const fractions = Array.from({ length: 201 }, (_, index) => {
    let date = `${1900 + index}-09-07`;
    while (getLunarFestival(toLunarDate(date)) !== "midAutumn") date = addDays(date, 1);
    return getMoonNight(date, taipei).illumination;
  });
  expect(Math.min(...fractions)).toBeGreaterThan(0.96);
  expect(Math.min(...fractions)).toBeLessThan(0.97);
});
