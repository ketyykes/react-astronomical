import { describe, expect, test } from "vite-plus/test";

import { getStargazing, getStargazingTonight } from "@/lib/astronomy/stargazing.server";
import { resolveCity } from "@/lib/cities";
import type { WeatherForecast } from "@/lib/weather.server";

const HOUR = 3_600_000;
const taipei = resolveCity("taipei");
const london = resolveCity("london");
const newYork = resolveCity("new-york");
const sydney = resolveCity("sydney");
const singapore = resolveCity("singapore");
// 台北 1/7 新月前後，夜裡大多沒有月亮
const noMoonAfternoon = new Date("2027-01-07T15:00:00+08:00");

// 從 start 起的逐時總雲量
function createForecast(start: string, clouds: number[]): WeatherForecast {
  const from = Date.parse(start);
  return {
    updatedAt: new Date(from),
    clouds: new Map(clouds.map((total, index) => [from + index * HOUR, total])),
  };
}

// 當晚 19 點至隔天 5 點各小時的雲量，前後都是全陰；台北當晚約 18:16 全暗、5:43 天亮
function getTaipeiNight(clouds: number[]) {
  const forecast = createForecast("2027-01-07T19:00:00+08:00", clouds);
  return getStargazing(noMoonAfternoon, taipei, forecast).nights[0];
}

function taipeiTime(time: string) {
  return new Date(`2027-01-${time}:00+08:00`);
}

describe("每晚的判斷", () => {
  test.each([
    // 剛好兩小時、雲量都低於 30%
    [
      "two_clear_hours",
      [80, 80, 29.9, 20.1, 80, 80, 80, 80, 80, 80, 80],
      "good",
      "07T21:00",
      "07T23:00",
      25,
    ],
    // 30% 不算低於 30%
    [
      "exactly_30_percent",
      [80, 80, 29, 30, 29, 80, 80, 80, 80, 80, 80],
      "mixed",
      "07T21:00",
      "08T00:00",
      88 / 3,
    ],
    [
      "one_clear_hour",
      [80, 80, 10, 80, 80, 80, 80, 80, 80, 80, 80],
      "mixed",
      "07T21:00",
      "07T22:00",
      10,
    ],
    // 不到 70% 就不算整晚多雲
    [
      "just_below_70",
      [70, 70, 70, 70, 70, 69.9, 70, 70, 70, 70, 70],
      "mixed",
      "08T00:00",
      "08T01:00",
      69.9,
    ],
    ["overcast_night_is_poor", Array(11).fill(70), "poor", null, null, null],
    // 有兩段時取雲量較少的一段
    [
      "clearest_run_wins",
      [20, 20, 20, 90, 5, 5, 90, 90, 90, 90, 90],
      "good",
      "07T23:00",
      "08T01:00",
      5,
    ],
    // 最後一小時在 5:43 天亮時結束，不足兩小時
    [
      "dawn_cuts_last_hour",
      [80, 80, 80, 80, 80, 80, 80, 80, 80, 10, 10],
      "mixed",
      "08T04:00",
      null,
      10,
    ],
    // 台北 2026-12-29 的實際預報：3 點還是陰天，放晴不到兩小時
    [
      "window_excludes_cloudy_hours",
      [100, 100, 100, 100, 98, 100, 100, 100, 98, 60, 60],
      "mixed",
      "08T04:00",
      null,
      60,
    ],
    // 連續三小時不到 70%，取其中雲最少的兩小時
    [
      "clearest_two_hours_of_a_long_run",
      [44, 21, 56, 92, 92, 98, 100, 97, 100, 100, 100],
      "mixed",
      "07T19:00",
      "07T21:00",
      32.5,
    ],
    ["whole_night_clear", Array(11).fill(0), "good", "07T19:00", null, 0],
  ])("night_rating_follows_cloud_rules %s", (_, clouds, rating, start, end, cloud) => {
    const night = getTaipeiNight(clouds);

    expect(night.rating).toBe(rating);
    if (rating === "poor") {
      expect(night.window).toBeNull();
    } else {
      expect(night.window).not.toBeNull();
    }
    if (start) {
      expect(night.window?.start).toEqual(taipeiTime(start));
    }
    if (start && end) {
      expect(night.window?.end).toEqual(taipeiTime(end));
    }
    if (cloud !== null) {
      expect(night.window?.cloud).toBeCloseTo(cloud, 5);
    }
  });

  test("short_clear_stretch_is_reported", () => {
    // 倫敦 2026-12-28 的實際預報：只有天亮前 43 分鐘放晴
    const now = new Date("2026-12-29T02:48:00Z");
    const forecast = createForecast("2026-12-29T02:00:00Z", [76, 97, 100, 84, 6]);
    const { rating, window, dark } = getStargazing(now, london, forecast).nights[0];

    expect(rating).toBe("mixed");
    expect(window).toEqual({ start: new Date("2026-12-29T06:00:00Z"), end: dark.end, cloud: 6 });
  });

  test("last_minutes_before_dawn_do_not_count", () => {
    // 紐約 2026-12-28 的實際預報：只有天亮前 14 分鐘不到 70%
    const forecast = createForecast(
      "2026-12-28T21:00:00-05:00",
      [100, 100, 100, 100, 99, 99, 85.2, 95, 94, 34],
    );
    const getNight = (time: string) =>
      getStargazing(new Date(`2026-12-${time}:00-05:00`), newYork, forecast).nights[0];

    expect(getNight("28T21:48")).toMatchObject({
      rating: "poor",
      window: null,
      minCloud: 85.2,
      cloudyFrom: new Date("2026-12-28T21:00:00-05:00"),
      briefBreak: new Date("2026-12-29T06:00:00-05:00"),
    });
    // 只剩這 14 分鐘時，就照實說
    expect(getNight("29T06:02")).toMatchObject({
      rating: "mixed",
      window: { cloud: 34 },
      cloudyFrom: null,
      briefBreak: null,
    });
  });

  test("first_minutes_after_dark_count", () => {
    // 雪梨 2026-12-30 的實際預報：21:13 天黑，只有 21 點那個小時不到 70%
    const forecast = createForecast("2026-12-30T21:00:00+11:00", [64, ...Array(7).fill(100)]);
    const now = new Date("2026-12-30T17:00:00+11:00");
    const { rating, window, dark } = getStargazing(now, sydney, forecast).nights[0];

    expect(rating).toBe("mixed");
    expect(window).toEqual({
      start: dark.start,
      end: new Date("2026-12-30T22:00:00+11:00"),
      cloud: 64,
    });
  });

  test("hours_before_the_chart_do_not_count", () => {
    // 新加坡 2026-12-29 在 19:56 天黑，和日落在同一個小時裡；圖與逐時表從 20 點開始
    const forecast = createForecast("2026-12-29T19:00:00+08:00", [71, ...Array(12).fill(95)]);
    const now = new Date("2026-12-29T15:00:00+08:00");
    const { rating, minCloud, cloudyFrom, hours } = getStargazing(now, singapore, forecast)
      .nights[0];

    expect(rating).toBe("poor");
    expect(minCloud).toBe(95);
    expect(cloudyFrom).toEqual(hours[0].time);
  });

  test("breaks_need_thirty_minutes", () => {
    // 台北 2027-01-07 約 18:16 天黑，5:43 天亮；21 點那個小時放晴
    const forecast = createForecast(
      "2027-01-07T18:00:00+08:00",
      [80, 80, 80, 40, 80, 80, 80, 80, 80, 80, 80, 80],
    );
    const getNight = (time: string) =>
      getStargazing(new Date(`2027-01-07T${time}:00+08:00`), taipei, forecast).nights[0];

    expect(getNight("21:30")).toMatchObject({ rating: "mixed", window: { cloud: 40 } });
    expect(getNight("21:31")).toMatchObject({
      rating: "poor",
      minCloud: 80,
      cloudyFrom: taipeiTime("07T22:00"),
      briefBreak: taipeiTime("07T21:00"),
    });
  });

  test("window_ends_when_darkness_ends", () => {
    const { window, dark } = getTaipeiNight(Array(11).fill(0));

    expect(window?.end).toEqual(dark.end);
  });

  test("three_nights_include_sky_and_moon", () => {
    const { nights, updatedAt } = getStargazing(noMoonAfternoon, taipei, null);

    expect(updatedAt).toBeNull();
    expect(nights.map(({ date }) => date)).toEqual(["2027-01-07", "2027-01-08", "2027-01-09"]);
    for (const night of nights) {
      expect(night).toMatchObject({ rating: "unknown", window: null, minCloud: null });
      expect(night.hasDarkness).toBe(true);
      expect(night.moonIllumination).toBeLessThan(0.1);
      // 日落到日出之間的整點
      expect(night.hours).toHaveLength(13);
      expect(night.hours[0]).toMatchObject({ isDark: false, cloud: null });
      expect(night.hours.filter(({ isDark }) => isDark)).toHaveLength(11);
    }
  });

  test("early_morning_stays_in_same_night", () => {
    // 凌晨 2 點仍屬於前一晚；已經過去的晴朗時段不再推薦
    const forecast = createForecast(
      "2027-01-07T19:00:00+08:00",
      [0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50],
    );
    const [tonight] = getStargazing(new Date("2027-01-08T02:10:00+08:00"), taipei, forecast).nights;

    expect(tonight).toMatchObject({ date: "2027-01-07", rating: "mixed", isOver: false });
    expect(tonight.window?.start).toEqual(taipeiTime("08T02:00"));

    // 天色已亮、還沒日出：仍是同一晚，但已沒有可看的時段
    const [ending] = getStargazing(new Date("2027-01-08T05:50:00+08:00"), taipei, forecast).nights;
    expect(ending).toMatchObject({ date: "2027-01-07", rating: "unknown", isOver: true });
  });

  test("past_minutes_do_not_count", () => {
    // 21 到 23 點少雲；22 點半時只剩半小時，21 點時剛好 2 小時
    const forecast = createForecast(
      "2027-01-07T19:00:00+08:00",
      [80, 80, 20, 20, 80, 80, 80, 80, 80, 80, 80],
    );
    const getRating = (time: string) =>
      getStargazing(new Date(`2027-01-07T${time}:00+08:00`), taipei, forecast).nights[0].rating;
    expect(getRating("21:00")).toBe("good");
    expect(getRating("21:01")).toBe("mixed");
  });

  test("last_hours_before_dawn_are_marked", () => {
    const getNight = (time: string, cloud: number) =>
      getStargazing(
        new Date(`2027-01-08T${time}:00+08:00`),
        taipei,
        createForecast("2027-01-07T19:00:00+08:00", Array(11).fill(cloud)),
      ).nights[0];
    // 約 5:43 天亮
    expect(getNight("03:30", 10)).toMatchObject({ rating: "good", isTooLate: false });
    expect(getNight("04:10", 10)).toMatchObject({ rating: "mixed", isTooLate: true });
    // 剩不到 30 分鐘，但整段都放晴
    expect(getNight("05:25", 10)).toMatchObject({ rating: "mixed", isTooLate: true });
    expect(getNight("05:25", 90)).toMatchObject({ rating: "poor", minCloud: 90 });
    // 雲本來就多，不是時間的問題
    expect(getNight("04:10", 50)).toMatchObject({ rating: "mixed", isTooLate: false });
  });

  test("tonight_alone_matches_first_night", () => {
    const forecast = createForecast("2027-01-07T19:00:00+08:00", Array(48).fill(20));
    // 先只算今晚，再算三晚
    const tonight = getStargazingTonight(noMoonAfternoon, taipei, forecast);
    const { nights } = getStargazing(noMoonAfternoon, taipei, forecast);

    expect(nights).toHaveLength(3);
    expect(nights[0]).toEqual(tonight);
  });

  test("partly_forecast_night_is_marked", () => {
    // 11 個天黑的整點中只有 6 個有預報
    expect(getTaipeiNight(Array(6).fill(90))).toMatchObject({
      rating: "poor",
      minCloud: 90,
      forecastEnd: taipeiTime("08T01:00"),
    });
    // 不到一半時不下結論，但已有兩小時少雲就足以判斷為適合
    expect(getTaipeiNight(Array(5).fill(90))).toMatchObject({ rating: "unknown", window: null });
    expect(getTaipeiNight([10, 10])).toMatchObject({
      rating: "good",
      forecastEnd: taipeiTime("07T21:00"),
    });
    expect(getTaipeiNight(Array(11).fill(90)).forecastEnd).toBeNull();
  });
});

describe("月光", () => {
  // 台北 12/28 月亮約 21:40 升起，被照亮約七成
  const getMoonNight = (now: string, clouds: number[]) =>
    getStargazing(
      new Date(`${now}T15:00:00+08:00`),
      taipei,
      createForecast(`${now}T19:00:00+08:00`, clouds),
    ).nights[0];

  test("night_rating_mentions_moonlight", () => {
    const cloudyEvening = [90, 90, 90, 90, 90, 0, 0, 0, 90, 90, 90];
    const clearEvening = [0, 0, 90, 90, 90, 90, 90, 90, 90, 90, 90];

    const moonlit = getMoonNight("2026-12-28", cloudyEvening);
    expect(moonlit.rating).toBe("good");
    expect(moonlit.moonIllumination).toBeGreaterThan(0.5);
    expect(moonlit.isMoonlit).toBe(true);

    // 同一晚，但建議時段在月亮升起之前
    const beforeMoonrise = getMoonNight("2026-12-28", clearEvening);
    expect(beforeMoonrise.rating).toBe("good");
    expect(beforeMoonrise.isMoonlit).toBe(false);

    // 月亮在天上，但被照亮不到一半
    const crescent = getMoonNight("2027-01-12", clearEvening);
    expect(crescent.hours.find(({ isDark }) => isDark)?.isMoonUp).toBe(true);
    expect(crescent.moonIllumination).toBeLessThan(0.5);
    expect(crescent.isMoonlit).toBe(false);
  });
});

test("moonrise_within_last_hour_counts", () => {
  // 花蓮 2027-11-18 的月亮在 21 點多升起，建議時段 20 到 22 點的兩個整點都還沒升起
  const hualien = resolveCity("hualien");
  const clouds = [90, 90, 5, 5, 90, 90, 90, 90, 90, 90, 90, 90];
  const forecast = createForecast("2027-11-18T18:00:00+08:00", clouds);
  const [night] = getStargazing(new Date("2027-11-18T15:00:00+08:00"), hualien, forecast).nights;

  expect(night.window).toMatchObject({
    start: new Date("2027-11-18T20:00:00+08:00"),
    end: new Date("2027-11-18T22:00:00+08:00"),
  });
  expect(night.windowMoon).toBe("part");
  expect(night.isMoonlit).toBe(true);
  expect(night.darkMoon).toBe("part");
});

describe("高緯度的夏夜", () => {
  test("night_without_darkness_uses_lowest_sun", () => {
    const now = new Date("2027-06-21T18:00:00+01:00");
    const forecast = createForecast("2027-06-21T18:00:00+01:00", Array(14).fill(10));

    // 倫敦夏至的太陽最低約在地平線下 15 度，仍有天黑時段
    expect(getStargazing(now, london, forecast).nights[0]).toMatchObject({ hasDarkness: true });

    // 往北到 58 度，太陽最低只到地平線下約 8.6 度，最低的時刻約在凌晨 1:02
    // 天色依城市代碼與日期快取，改用另一個代碼才不會取到倫敦的結果
    const north = { ...london, id: "tokyo" as const, latitude: 58 };
    const [night] = getStargazing(now, north, forecast).nights;
    expect(night.hasDarkness).toBe(false);
    expect(night.date).toBe("2027-06-21");
    const middle = (night.dark.start.getTime() + night.dark.end.getTime()) / 2;
    expect(Math.abs(middle - Date.parse("2027-06-22T01:02:00+01:00"))).toBeLessThan(3 * 60_000);
    expect(night.hours.every(({ isDark }) => !isDark)).toBe(true);
    expect(night.rating).toBe("good");
    expect(night.window?.end).toEqual(night.dark.end);
  });
});
