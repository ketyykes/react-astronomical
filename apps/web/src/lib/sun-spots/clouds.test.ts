import { expect, test } from "vite-plus/test";

import type { CloudLayers, WeatherForecast } from "@/lib/weather.server";

import { getSightingClouds } from "./clouds.server";
import { getSpot } from "./sightings.server";

const HOUR = Date.parse("2026-12-31T23:00:00Z");
// 元旦 07:04，用 07:00 那一筆
const TIME = Date.parse("2027-01-01T07:04:00+08:00");

function createForecast(total: number, layers: CloudLayers): WeatherForecast {
  return {
    updatedAt: new Date(HOUR),
    clouds: new Map([[HOUR, total]]),
    layers: new Map([[HOUR, layers]]),
  };
}

test("clouds_below_the_summit_are_not_in_the_way", () => {
  const seaOfClouds = createForecast(90, { low: 90, medium: 5, high: 0 });

  // 祝山在 2,451 公尺，低雲在腳下
  expect(getSightingClouds(getSpot("alishan")!, TIME, seaOfClouds)).toEqual({
    cover: 5,
    rating: "clear",
    below: 90,
  });
  // 海邊同樣的雲量就看不到
  expect(getSightingClouds(getSpot("sanxiantai")!, TIME, seaOfClouds)).toEqual({
    cover: 90,
    rating: "cloudy",
    below: null,
  });

  // 中雲與高雲互相重疊：40% 與 50% 合起來是 70%
  const above = createForecast(75, { low: 0, medium: 40, high: 50 });
  expect(getSightingClouds(getSpot("yushan")!, TIME, above)).toEqual({
    cover: 70,
    rating: "cloudy",
    below: 0,
  });
  // 平地只看總雲量
  const total = createForecast(30, { low: 90, medium: 5, high: 0 });
  expect(getSightingClouds(getSpot("longpan")!, TIME, total)?.rating).toBe("mixed");
});

test("clouds_only_for_forecast_days", () => {
  const forecast = createForecast(10, { low: 10, medium: 0, high: 0 });
  const nextDay = TIME + 24 * 3_600_000;

  for (const id of ["alishan", "sanxiantai"]) {
    expect(getSightingClouds(getSpot(id)!, nextDay, forecast)).toBeNull();
    expect(getSightingClouds(getSpot(id)!, TIME, null)).toBeNull();
  }
});
