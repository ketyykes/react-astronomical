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

test("clearest_months_are_dark_enough", () => {
  expect(getPlaceClimate("yellowknife").clearest).toEqual({
    months: [2, 3],
    cloud: 50,
    isUniform: false,
  });
  // 4 月的雲更少，但夜裡只有 3 小時天黑
  expect(getPlaceClimate("rovaniemi").clearest.months).toEqual([3, 9]);
  // 冰島每個月都差不多
  expect(getPlaceClimate("reykjavik").clearest).toMatchObject({ isUniform: true });

  for (const { id } of AURORA_PLACES) {
    const { darkHours, clearest } = getPlaceClimate(id);
    expect(clearest.months.length, id).toBeGreaterThan(0);
    for (const month of clearest.months) {
      expect(darkHours[month - 1], `${id} ${month} 月`).toBeGreaterThanOrEqual(4);
    }
  }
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
  // 春分與秋分前後的磁暴比冬至多一半以上
  const [, , march, april, , , , , september, october, , december] = STORM_DAYS.percent;
  expect(Math.min(march, april, september, october)).toBeGreaterThan(december * 1.5);
});
