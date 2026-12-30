import { Body, Observer } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { METEOR_SHOWERS, type MeteorShowerId } from "@/lib/astronomy/meteor-showers";
import {
  findShower,
  getActiveShowers,
  getNearbyNights,
  getNextPeak,
  getPeakTime,
  getShowerNight,
} from "@/lib/astronomy/meteor-showers.server";
import { getHorizontalPosition } from "@/lib/astronomy/tonight.server";
import { type CityId, resolveCity } from "@/lib/cities";
import { formatTime, getLocalDate } from "@/lib/format-time";

const HOUR = 3_600_000;
const quadrantids = findShower("quadrantids")!;

describe("流星雨參數表", () => {
  test("zhr_range_contains_zhr", () => {
    const outOfRange = METEOR_SHOWERS.filter(
      ({ zhr, zhrRange }) => zhrRange && (zhr < zhrRange[0] || zhr > zhrRange[1]),
    );

    expect(outOfRange).toEqual([]);
  });
});

describe("流星雨極大時刻", () => {
  test("peak_time_matches_published_forecast", () => {
    const peak = getPeakTime(quadrantids, 2025).getTime();

    expect(peak).toBeGreaterThanOrEqual(Date.parse("2025-01-03T14:30:00Z"));
    expect(peak).toBeLessThanOrEqual(Date.parse("2025-01-03T17:30:00Z"));
  });

  test("next_peak_crosses_year_boundary", () => {
    const peak = getNextPeak(quadrantids, new Date("2026-12-28T00:00:00Z")).getTime();

    expect(Math.abs(peak - Date.parse("2027-01-04T03:30:00Z"))).toBeLessThanOrEqual(HOUR);
  });

  test("peak_dates_match_imo_2027_calendar", () => {
    const peakDates = Object.fromEntries(
      METEOR_SHOWERS.map((shower) => [
        shower.iauCode,
        getPeakTime(shower, 2027).toISOString().slice(0, 10),
      ]),
    );

    expect(peakDates).toEqual({
      QUA: "2027-01-04",
      LYR: "2027-04-23",
      ETA: "2027-05-06",
      CAP: "2027-07-31",
      SDA: "2027-07-31",
      PER: "2027-08-13",
      DRA: "2027-10-09",
      ORI: "2027-10-22",
      STA: "2027-11-06",
      NTA: "2027-11-13",
      LEO: "2027-11-18",
      GEM: "2027-12-14",
      URS: "2027-12-23",
    });
  });

  test("quadrantids_peak_matches_imo_2027_time", () => {
    const peak = getPeakTime(quadrantids, 2027).getTime();

    expect(Math.abs(peak - Date.parse("2027-01-04T03:25:00Z"))).toBeLessThanOrEqual(HOUR / 2);
  });
});

function getNight(showerId: MeteorShowerId, year: number, cityId: CityId = "taipei") {
  const shower = findShower(showerId)!;
  return getShowerNight(shower, getPeakTime(shower, year), resolveCity(cityId));
}

describe("城市觀賞條件", () => {
  test("rate_is_zero_when_radiant_is_down", () => {
    const { samples } = getNight("quadrantids", 2027);
    // 只看天色全黑的時刻，確認歸零的原因是輻射點而不是暮光
    const dark = samples.filter((sample) => sample.sunAltitude < -18);
    const radiantDown = dark.filter((sample) => sample.radiantAltitude <= 0);

    expect(radiantDown.length).toBeGreaterThan(0);
    expect(radiantDown.every((sample) => sample.rate === 0)).toBe(true);
    expect(dark.some((sample) => sample.rate > 0)).toBe(true);
  });

  test("interpolated_altitudes_match_direct_calculation", () => {
    const { latitude, longitude } = resolveCity("taipei");
    const observer = new Observer(latitude, longitude, 0);

    // 2029 年雙子座流星雨當夜，月亮的赤經由 24 時回到 0 時
    for (const { id } of METEOR_SHOWERS) {
      for (const year of [2027, 2029]) {
        for (const { time, sunAltitude, moonAltitude } of getNight(id, year).samples) {
          const label = `${id} ${time.toISOString()}`;
          const sun = getHorizontalPosition(Body.Sun, time, observer).altitude;
          const moon = getHorizontalPosition(Body.Moon, time, observer).altitude;
          expect(Math.abs(sunAltitude - sun), label).toBeLessThan(0.05);
          expect(Math.abs(moonAltitude - moon), label).toBeLessThan(0.05);
        }
      }
    }
  });

  test("best_time_has_highest_rate", () => {
    const { samples, best } = getNight("geminids", 2027);
    const highest = samples.find(({ time }) => time.getTime() === best!.time.getTime());

    expect(highest!.rate).toBe(Math.max(...samples.map(({ rate }) => rate)));
    expect(highest!.radiantAltitude).toBe(best!.radiantAltitude);
  });

  test("moonlight_lowers_expected_rate", () => {
    const newMoon = getNight("perseids", 2026);
    const brightMoon = getNight("perseids", 2025);

    expect(newMoon.best!.rate).toBeGreaterThan(brightMoon.best!.rate);
    expect(newMoon.best!.interference).toBe("none");
    expect(brightMoon.best!.interference).toBe("severe");
  });

  test("interference_covers_whole_best_window", () => {
    // 月亮在最佳時段內越升越高，預估值最高的那一刻月亮還低，不能代表整個時段
    expect(getNight("orionids", 2027, "tokyo").best!.interference).toBe("mild");
    expect(getNight("northern-taurids", 2027, "taipei").best!.interference).toBe("severe");
  });

  test("taipei_geminids_best_window", () => {
    const { nightStart, best } = getNight("geminids", 2027);

    expect(nightStart).toEqual(new Date("2027-12-14T12:00:00+08:00"));
    expect(best!.from.getTime()).toBeGreaterThan(nightStart.getTime());
    expect(best!.to.getTime()).toBeLessThan(Date.parse("2027-12-15T07:00:00+08:00"));
    expect(best!.to.getTime()).toBeGreaterThan(best!.from.getTime());
    expect(best!.radiantAltitude).toBeGreaterThan(60);
  });

  test("daytime_peak_uses_the_better_adjacent_night", () => {
    // 極大在台北 1 月 4 日 11:30：4 日清晨與極大只差 6 小時，優於 5 日清晨
    const { nightStart, best } = getNight("quadrantids", 2027);

    expect(nightStart).toEqual(new Date("2027-01-03T12:00:00+08:00"));
    expect(best!.rate).toBeGreaterThan(0);
  });

  test("best_is_null_when_radiant_never_rises", () => {
    const { samples, best, isRadiantNeverUp } = getNight("ursids", 2027, "sydney");

    expect(samples.length).toBeGreaterThan(0);
    expect(samples.every((sample) => sample.radiantAltitude < 0 && sample.rate === 0)).toBe(true);
    expect(best).toBeNull();
    expect(isRadiantNeverUp).toBe(true);
    expect(getNight("ursids", 2027).isRadiantNeverUp).toBe(false);
  });

  test("no_moon_interference_without_best_window", () => {
    // 2027 年英仙座極大時月亮明亮，但雪梨整夜看不到輻射點，月光影響沒有意義
    const { best, moon } = getNight("perseids", 2027, "sydney");

    expect(best).toBeNull();
    expect(moon).toEqual({ illumination: expect.any(Number) });
  });

  test("rates_depend_on_the_sky", () => {
    // 新月年份：每差 1 等，顆數差 r 倍
    const { populationIndex } = findShower("geminids")!;
    const { rates, rate } = getNight("geminids", 2026).best!;
    expect(rates.dark).toBe(rate);
    expect(rates.dark / rates.suburb).toBeCloseTo(populationIndex, 0);
    expect(rates.dark / rates.city).toBeGreaterThan(populationIndex ** 2.3);
    expect(rates.dark / rates.city).toBeLessThan(populationIndex ** 2.7);

    // 滿月比郊外的光害亮得多，郊外和暗空差不多；市中心兩種光加在一起，仍然更少
    const bright = getNight("perseids", 2025).best!;
    expect(bright.interference).toBe("severe");
    expect(bright.rates.dark - bright.rates.suburb).toBeLessThanOrEqual(2);
    expect(bright.rates.city).toBeLessThan(bright.rates.suburb);
  });

  test("nights_around_the_peak", () => {
    const taipei = resolveCity("taipei");
    const night = getNight("quadrantids", 2027);
    const nights = getNearbyNights(quadrantids, night, taipei, 3);
    expect(nights.map(({ nightStart }) => getLocalDate(nightStart, "Asia/Taipei"))).toEqual([
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
      "2027-01-04",
      "2027-01-05",
      "2027-01-06",
    ]);
    // 極大那晚和原本的計算相同；高峰很短，差一晚就少一半以上
    expect(nights[3].best).toEqual(night.best);
    const rates = nights.map(({ best }) => best?.rate ?? 0);
    expect(rates[2]).toBeLessThan(rates[3] / 2);
    expect(rates[4]).toBeLessThan(rates[3] / 2);

    // 日光節約時間調整的前後也是當地正午
    const london = resolveCity("london");
    const orionids = findShower("orionids")!;
    const starts = getNearbyNights(orionids, getNight("orionids", 2027, "london"), london, 12);
    for (const { nightStart } of starts) {
      expect(formatTime(nightStart, "en", "Europe/London")).toBe("12:00");
    }
  });

  test("tonight_adds_active_showers", () => {
    const taipei = resolveCity("taipei");
    const getIds = (date: string) =>
      getActiveShowers(new Date(`${date}T12:00:00+08:00`), taipei).map(({ shower }) => shower.id);
    // 象限儀座 12 月 28 日到 1 月 12 日
    expect(getIds("2026-12-27")).toEqual([]);
    expect(getIds("2026-12-30")).toEqual(["quadrantids"]);
    expect(getIds("2027-01-12")).toEqual(["quadrantids"]);
    expect(getIds("2027-01-13")).toEqual([]);
    expect(getIds("2027-08-13")[0]).toBe("perseids");

    const [peak] = getActiveShowers(new Date("2027-01-03T12:00:00+08:00"), taipei);
    expect(peak.best).toEqual(getNight("quadrantids", 2027).best);
    const [early] = getActiveShowers(new Date("2026-12-30T12:00:00+08:00"), taipei);
    expect(early.best).toBeNull();
  });
});
