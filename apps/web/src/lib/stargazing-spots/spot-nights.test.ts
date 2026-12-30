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
  for (const { id, latitude, longitude, sourceUrl, officialUrl } of STARGAZING_SPOTS) {
    // 台灣、澎湖、金門與馬祖的範圍
    expect(latitude, id).toBeGreaterThan(21.8);
    expect(latitude, id).toBeLessThan(26.4);
    expect(longitude, id).toBeGreaterThan(118.1);
    expect(longitude, id).toBeLessThan(122.1);
    for (const url of [sourceUrl, officialUrl]) {
      expect(url, id).toMatch(/^https:\/\/[a-z0-9.-]+\.(tw|net|taipei)\//);
    }
  }
  const latitudes = STARGAZING_SPOTS.map(({ latitude }) => latitude);
  expect(latitudes).toEqual([...latitudes].sort((a, b) => b - a));
});

test("tonight_picks_the_clearest_spot", () => {
  const clear = getSpotNights(
    NOW,
    withSpots({
      dasyueshan: createForecast(() => 0),
      tataka: createForecast(() => 10),
      longpan: createForecast(() => 25),
    }),
  );
  expect(clear.dates).toEqual(["2027-01-05", "2027-01-06", "2027-01-07"]);
  expect(clear.startsTonight).toBe(true);
  expect(clear.clearest).toMatchObject({ id: "dasyueshan", night: { rating: "good" } });
  expect(clear.later).toBeNull();
  // 清單從雲最少的排起，雲量差不多時海拔高的在前
  expect(clear.spots.slice(0, 4).map(({ spot }) => spot.id)).toEqual([
    "dasyueshan",
    "tataka",
    "longpan",
    "xiaofengkou",
  ]);

  // 雲少的優先於雲更少但時段太短的
  const { clearest } = getSpotNights(
    NOW,
    withSpots({
      ogasawara: createForecast((_, hour) => (hour === 22 ? 0 : 60)),
      tataka: createForecast(() => 28),
    }),
  );
  expect(clearest?.id).toBe("tataka");

  // 今晚的雲都太多時，找接下來兩晚最少的
  const later = getSpotNights(
    NOW,
    withSpots({
      dapochi: createForecast((night) => (night === 1 ? 20 : 95)),
      qingtiangang: createForecast((night) => (night === 2 ? 50 : 95)),
    }),
  );
  expect(later.clearest).toBeNull();
  expect(later.later).toMatchObject({ id: "dapochi", night: { date: "2027-01-06" } });

  // 剩不到 2 小時天黑時來不及出發，改從下一晚開始
  for (const [time, startsTonight] of [
    ["2027-01-06T03:30:00+08:00", true],
    ["2027-01-06T04:30:00+08:00", false],
    ["2027-01-06T06:10:00+08:00", false],
  ] as const) {
    const nights = getSpotNights(
      new Date(time),
      withSpots(
        {},
        createForecast(() => 0),
      ),
    );
    expect(nights.startsTonight, time).toBe(startsTonight);
    expect(nights.dates[0], time).toBe(startsTonight ? "2027-01-05" : "2027-01-06");
    expect(nights.clearest?.night.rating, time).toBe("good");
  }

  // 全台放晴時，海拔高的優先，不是最北邊的
  expect(
    getSpotNights(
      NOW,
      withSpots(
        {},
        createForecast(() => 0),
      ),
    ).clearest?.id,
  ).toBe("xiaofengkou");
  // 只差幾個百分點也以雲少的為準，寫「最少」才不會錯
  const similar = getSpotNights(
    NOW,
    withSpots({ qingtiangang: createForecast(() => 11), tataka: createForecast(() => 14) }),
  );
  expect(similar.clearest?.id).toBe("qingtiangang");
});

test("missing_forecasts_are_listed", () => {
  const partial = getSpotNights(
    NOW,
    withSpots({ lalashan: null, longpan: createForecast(() => 5) }),
  );
  expect(partial.spots).toHaveLength(STARGAZING_SPOTS.length);
  const lalashan = partial.spots.find(({ spot }) => spot.id === "lalashan")!;
  expect(lalashan.nights.map(({ rating }) => rating)).toEqual(["unknown", "unknown", "unknown"]);
  expect(partial.clearest?.id).toBe("longpan");

  const none = getSpotNights(NOW, withSpots({}, null));
  expect(none).toMatchObject({ updatedAt: null, clearest: null, later: null });
  expect(none.spots).toHaveLength(STARGAZING_SPOTS.length);
});
