import { expect, test } from "vite-plus/test";

import { getSightingClouds } from "./clouds.server";

const HOUR = 3_600_000;
// 元旦 07:05，用 07:00 那一筆
const TIME = Date.parse("2027-01-01T07:05:00+08:00");

const createForecast = (cover: number) => ({
  updatedAt: new Date(TIME),
  clouds: new Map([[Math.floor(TIME / HOUR) * HOUR, cover]]),
});

test("clouds_use_the_same_levels_as_stargazing", () => {
  const getRating = (cover: number) => getSightingClouds(TIME, createForecast(cover));

  expect(getRating(29)).toEqual({ cover: 29, rating: "clear" });
  expect(getRating(30)).toEqual({ cover: 30, rating: "mixed" });
  expect(getRating(69)).toEqual({ cover: 69, rating: "mixed" });
  expect(getRating(70)).toEqual({ cover: 70, rating: "cloudy" });
});

test("clouds_only_for_forecast_days", () => {
  expect(getSightingClouds(TIME + 24 * HOUR, createForecast(10))).toBeNull();
  expect(getSightingClouds(TIME, null)).toBeNull();
});
