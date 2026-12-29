import { expect, test } from "vite-plus/test";

import climate from "./climate.json";
import { getPlaceClimate, STORM_DAYS } from "./climate.server";
import { AURORA_PLACES } from "./places";

const toDay = (monthDay: string) => Date.parse(`2027-${monthDay}`) / 86_400_000;

test("season_matches_the_official_one", () => {
  // 費爾班克斯官方的極光季是 8 月 21 日到 4 月 21 日
  // https://www.explorefairbanks.com/explore-the-area/aurora-season/
  const season = getPlaceClimate("fairbanks").season!;
  expect(Math.abs(toDay(season.start) - toDay("08-21"))).toBeLessThanOrEqual(3);
  expect(Math.abs(toDay(season.end) - toDay("04-21"))).toBeLessThanOrEqual(3);
  // 班夫與南半球的緯度較低，夏天也會天黑
  expect(getPlaceClimate("banff").season).toBeNull();
  expect(getPlaceClimate("hobart").season).toBeNull();
});

test("best_months_are_dark_and_clear", () => {
  // 一晚最多算 8 小時，天黑又沒有雲的時間最長的月份
  expect(getPlaceClimate("yellowknife").best).toEqual({
    months: [1, 2, 3, 12],
    hours: 4,
    cloud: 53,
  });
  // 3 月和 9 月一樣好，中間的月份不夠暗
  expect(getPlaceClimate("rovaniemi").best.months).toEqual([3, 9]);
  // 班夫 7 月的雲最少，但一晚只有 4 小時天黑
  expect(getPlaceClimate("banff").best.months).toEqual([8, 9, 10]);
  // 挪威的雲多，最好的月份一晚也只有一個多小時
  expect(getPlaceClimate("tromso").best.hours).toBe(1);

  for (const { id } of AURORA_PLACES) {
    const { clouds, darkHours, best } = getPlaceClimate(id);
    expect(best.months.length, id).toBeGreaterThan(0);
    const getClearHours = (month: number) =>
      Math.min(darkHours[month - 1], 8) * (1 - (clouds[month - 1] ?? 100) / 100);
    const highest = Math.max(...darkHours.map((_, index) => getClearHours(index + 1)));
    for (let month = 1; month <= 12; month += 1) {
      const isBest = getClearHours(month) >= highest * 0.8;
      expect(best.months.includes(month), `${id} ${month} 月`).toBe(isBest);
    }
  }
});

test("longest_night_uses_unrounded_hours", () => {
  // 班夫 12 月 13.3 小時、1 月 12.9 小時，取整後一樣是 13
  expect(getPlaceClimate("banff").longestMonth).toBe(12);
  expect(getPlaceClimate("hobart").longestMonth).toBe(6);
});

test("climate_is_generated_for_every_place", () => {
  // 增減地點後要重新執行 scripts/generate-aurora-climate.ts
  expect(Object.keys(climate.places)).toEqual(AURORA_PLACES.map(({ id }) => id));
  for (const { id } of AURORA_PLACES) {
    const { clouds, darkHours } = getPlaceClimate(id);
    expect(clouds, id).toHaveLength(12);
    expect(darkHours, id).toHaveLength(12);
    // 天黑的月份一定有雲量
    expect(
      clouds.every((cloud, month) => cloud !== null || darkHours[month] === 0),
      id,
    ).toBe(true);
  }
  // 春分與秋分前後的磁暴比冬至多一半以上；只算最近 30 年
  expect(STORM_DAYS.years[1] - STORM_DAYS.years[0]).toBe(29);
  const [, , march, april, , , , , september, october, , december] = STORM_DAYS.percent;
  expect(Math.min(march, april, september, october)).toBeGreaterThan(december * 1.5);
});
