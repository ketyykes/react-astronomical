import { expect, test } from "vite-plus/test";

import type { WeatherForecast } from "@/lib/weather.server";

import { getSpotNights } from "./spot-nights.server";
import { STARGAZING_SPOTS, type StargazingSpotId } from "./spots";

const HOUR = 3_600_000;
const NOW = new Date("2027-01-05T15:00:00+08:00");

/** 未來 80 小時的雲量；getCloud 的 night 是第幾晚（0 是今晚） */
function createForecast(getCloud: (night: number, hour: number) => number): WeatherForecast {
  const clouds = new Map<number, number>();
  for (let index = 0; index < 80; index += 1) {
    const time = NOW.getTime() + index * HOUR;
    // 以正午分界的第幾晚，以及當地的幾點
    const night = Math.floor((index + 3) / 24);
    clouds.set(time, getCloud(night, (15 + index) % 24));
  }
  return { updatedAt: new Date("2027-01-05T12:00:00+08:00"), clouds };
}

const cloudy = createForecast(() => 95);
/** 除了指定的地點，其他都用 fallback */
const withSpots = (
  forecasts: Partial<Record<StargazingSpotId, WeatherForecast | null>>,
  fallback: WeatherForecast | null = cloudy,
) => STARGAZING_SPOTS.map(({ id }) => (id in forecasts ? forecasts[id]! : fallback));

test("spots_have_official_sources", () => {
  expect(STARGAZING_SPOTS.length).toBeGreaterThanOrEqual(14);
  expect(new Set(STARGAZING_SPOTS.map(({ id }) => id)).size).toBe(STARGAZING_SPOTS.length);
  for (const { id, latitude, longitude, sourceUrl, noticeUrl } of STARGAZING_SPOTS) {
    // 台灣、澎湖、金門與馬祖的範圍
    expect(latitude, id).toBeGreaterThan(21.8);
    expect(latitude, id).toBeLessThan(26.4);
    expect(longitude, id).toBeGreaterThan(118.1);
    expect(longitude, id).toBeLessThan(122.1);
    for (const url of [sourceUrl, noticeUrl]) {
      expect(url, id).toMatch(/^https:\/\/[a-z.-]+\.(tw|net|taipei)\//);
    }
  }
  const latitudes = STARGAZING_SPOTS.map(({ latitude }) => latitude);
  expect(latitudes).toEqual([...latitudes].sort((a, b) => b - a));
});

test("tonight_picks_an_open_spot", () => {
  // 雲最少的大雪山要住宿，答案是可以直接去的小風口
  const clear = getSpotNights(
    NOW,
    withSpots({
      dasyueshan: createForecast(() => 0),
      xiaofengkou: createForecast(() => 10),
      longpan: createForecast(() => 25),
    }),
  );
  expect(clear.dates).toEqual(["2027-01-05", "2027-01-06", "2027-01-07"]);
  expect(clear.startsTonight).toBe(true);
  expect(clear.best).toMatchObject({ id: "xiaofengkou", night: { rating: "good" } });
  expect(clear.later).toBeNull();
  const dasyueshan = clear.spots.find(({ spot }) => spot.id === "dasyueshan")!;
  expect(dasyueshan.nights[0].rating).toBe("good");
  // 清單從最適合的排到最不適合的，相同的由北到南
  expect(clear.spots.slice(0, 4).map(({ spot }) => spot.id)).toEqual([
    "dasyueshan",
    "xiaofengkou",
    "longpan",
    "qingtiangang",
  ]);

  // 適合的優先於雲更少但時段太短的
  const { best } = getSpotNights(
    NOW,
    withSpots({
      yuanfeng: createForecast((_, hour) => (hour === 22 ? 0 : 60)),
      tataka: createForecast(() => 28),
    }),
  );
  expect(best?.id).toBe("tataka");

  // 今晚都不適合時，找接下來兩晚最有機會的
  const later = getSpotNights(
    NOW,
    withSpots({
      dapochi: createForecast((night) => (night === 1 ? 20 : 95)),
      qingtiangang: createForecast((night) => (night === 2 ? 50 : 95)),
    }),
  );
  expect(later.best).toBeNull();
  expect(later.later).toMatchObject({ id: "dapochi", night: { date: "2027-01-06" } });

  // 天快亮時改從下一晚開始
  const dawn = getSpotNights(new Date("2027-01-06T06:10:00+08:00"), withSpots({}));
  expect(dawn.startsTonight).toBe(false);
  expect(dawn.dates[0]).toBe("2027-01-06");
});

test("missing_forecasts_are_listed", () => {
  const partial = getSpotNights(
    NOW,
    withSpots({ lalashan: null, longpan: createForecast(() => 5) }),
  );
  expect(partial.spots).toHaveLength(STARGAZING_SPOTS.length);
  const lalashan = partial.spots.find(({ spot }) => spot.id === "lalashan")!;
  expect(lalashan.nights.map(({ rating }) => rating)).toEqual(["unknown", "unknown", "unknown"]);
  expect(partial.best?.id).toBe("longpan");

  const none = getSpotNights(NOW, withSpots({}, null));
  expect(none).toMatchObject({ updatedAt: null, best: null, later: null });
  expect(none.spots).toHaveLength(STARGAZING_SPOTS.length);
});
