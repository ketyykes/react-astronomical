import { Body, Observer } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { getHorizontalPosition } from "@/lib/astronomy/tonight.server";
import { parseKpForecast } from "@/lib/aurora/kp-forecast.server";
import { getAuroraNights } from "@/lib/aurora/nights.server";
import { resolveAuroraPlace } from "@/lib/aurora/places";
import { getLocalDate, toLocalIso } from "@/lib/format-time";
import type { WeatherForecast } from "@/lib/weather.server";

const TROMSO = resolveAuroraPlace("tromso");
const REYKJAVIK = resolveAuroraPlace("reykjavik");
const HOBART = resolveAuroraPlace("hobart");
const YELLOWKNIFE = resolveAuroraPlace("yellowknife");
const QUEENSTOWN = resolveAuroraPlace("queenstown");
const HOUR = 3_600_000;
// 加拿大的阿勒特，12 月正午的太陽也在地平線下 16 度
const ALERT = {
  latitude: 82.5,
  longitude: -62.35,
  geomagneticLatitude: 87,
  timeZone: "America/Toronto",
};

function getAltitude(body: Body, time: Date, place: { latitude: number; longitude: number }) {
  return getHorizontalPosition(body, time, new Observer(place.latitude, place.longitude, 0))
    .altitude;
}

function createKp(records: [time: string, kp: number, scale?: string][]) {
  return parseKpForecast(
    records.map(([time, kp, scale]) => ({
      time_tag: time,
      kp,
      observed: "predicted",
      noaa_scale: scale ?? null,
    })),
  );
}

test("nights_handle_polar_day_and_night", () => {
  // 每個地點天黑的起訖都是太陽在地平線下 12 度，期間都更低，日期是當地日期
  const cases: [string, Parameters<typeof getAuroraNights>[1], string, string[]][] = [
    ["特羅姆瑟 12 月", TROMSO, "2026-12-28T11:00:00Z", ["2026-12-28", "2026-12-29", "2026-12-30"]],
    [
      "雷克雅維克 3 月",
      REYKJAVIK,
      "2027-03-20T12:00:00Z",
      ["2027-03-20", "2027-03-21", "2027-03-22"],
    ],
    // 荷巴特 12 月 31 日 23 時（UTC+11），仍是世界時 31 日中午
    ["荷巴特跨年", HOBART, "2026-12-31T12:00:00Z", ["2026-12-31", "2027-01-01", "2027-01-02"]],
  ];
  for (const [name, place, time, dates] of cases) {
    const now = new Date(time);
    const nights = getAuroraNights(now, place, null);
    expect(
      nights.map(({ date }) => date),
      name,
    ).toEqual(dates);
    for (const night of nights) {
      if (night.darkness !== "night") {
        throw new Error(`${name} 應有天黑的時段`);
      }
      const { start, end } = night;
      expect(getAltitude(Body.Sun, start, place), name).toBeCloseTo(-12, 1);
      expect(getAltitude(Body.Sun, end, place), name).toBeCloseTo(-12, 1);
      const middle = new Date((start.getTime() + end.getTime()) / 2);
      expect(getAltitude(Body.Sun, middle, place), name).toBeLessThan(-12);
      expect(end > start && end > now, name).toBe(true);
      expect(getLocalDate(start, place.timeZone), name).toBe(night.date);
      expect(night.kp, name).toBeNull();
    }
  }

  // 特羅姆瑟 12 月整天沒有日出，但中午前後的天色仍不夠暗
  const [tromso] = getAuroraNights(new Date("2026-12-28T11:00:00Z"), TROMSO, null);
  if (tromso.darkness !== "night") {
    throw new Error("應有天黑的時段");
  }
  expect(toLocalIso(tromso.start, TROMSO.timeZone)).toMatch(/^2026-12-28T1[56]:/);
  expect(toLocalIso(tromso.end, TROMSO.timeZone)).toMatch(/^2026-12-29T0[678]:/);

  // 過了午夜、還沒天亮時，第一晚是正在進行的前一天；天亮後才換成當天
  const getDates = (time: string, place = REYKJAVIK) =>
    getAuroraNights(new Date(time), place, null).map(({ date }) => date);
  expect(getDates("2027-03-21T03:00:00Z")[0]).toBe("2027-03-20");
  expect(getDates("2027-03-21T07:00:00Z")).toEqual(["2027-03-21", "2027-03-22", "2027-03-23"]);

  // 永晝：沒有時段，也沒有 Kp 與月亮；凌晨時從當天算起
  const summerKp = createKp([["2027-06-21T21:00:00", 7, "G3"]]);
  for (const time of ["2027-06-21T10:00:00Z", "2027-06-21T01:00:00Z"]) {
    expect(getAuroraNights(new Date(time), TROMSO, summerKp), time).toEqual([
      { date: "2027-06-21", darkness: "none" },
      { date: "2027-06-22", darkness: "none" },
      { date: "2027-06-23", darkness: "none" },
    ]);
  }

  // 整天天黑：沒有起訖，Kp 看從正午起的一整天
  const polarKp = createKp([
    ["2026-12-28T15:00:00", 1],
    ["2026-12-28T18:00:00", 3],
    ["2026-12-29T15:00:00", 5, "G1"],
  ]);
  const polarNights = getAuroraNights(new Date("2026-12-28T17:00:00Z"), ALERT, polarKp);
  expect(polarNights).toMatchObject([
    { date: "2026-12-28", darkness: "allDay", kp: { max: 5, stormScale: "G1" } },
    { date: "2026-12-29", darkness: "allDay", kp: { max: 5 } },
    { date: "2026-12-30", darkness: "allDay", kp: null },
  ]);
  expect(polarNights[0]).not.toHaveProperty("start");
  // 整天天黑時，過了午夜仍從進行中的那一天算起
  expect(getDates("2026-12-29T08:00:00Z", { ...REYKJAVIK, ...ALERT })[0]).toBe("2026-12-28");
});

test("night_kp_is_highest_during_darkness", () => {
  // 雷克雅維克 3 月 20 日約 20:52 天黑、隔天約 06:04 天亮（UTC）
  const kp = createKp([
    // 天黑前就結束
    ["2027-03-20T15:00:00", 8, "G4"],
    ["2027-03-20T18:00:00", 2],
    ["2027-03-20T21:00:00", 3.33],
    ["2027-03-21T00:00:00", 6, "G2"],
    ["2027-03-21T03:00:00", 4],
    ["2027-03-21T06:00:00", 1],
    // 天亮後
    ["2027-03-21T09:00:00", 9, "G5"],
    ["2027-03-21T12:00:00", 1],
    ["2027-03-21T15:00:00", 1],
    ["2027-03-21T18:00:00", 2],
    ["2027-03-21T21:00:00", 2.67],
  ]);
  const getKp = (time: string) =>
    getAuroraNights(new Date(time), REYKJAVIK, kp).map((night) =>
      night.darkness === "none" ? undefined : night.kp,
    );

  expect(getKp("2027-03-20T12:00:00Z")).toEqual([
    { max: 6, stormScale: "G2", isPartial: false },
    // 預報只到這一晚的半夜
    { max: 2.67, stormScale: null, isPartial: true },
    null,
  ]);
  // 進行中的夜晚只看還沒過去的部分
  expect(getKp("2027-03-21T03:30:00Z")[0]).toEqual({ max: 4, stormScale: null, isPartial: false });
});

test("night_moon_matches_position", () => {
  const visibilities = new Set<string>();
  for (let day = 0; day < 28; day += 3) {
    const now = new Date(Date.UTC(2027, 0, 5 + day, 12));
    for (const place of [TROMSO, HOBART]) {
      for (const night of getAuroraNights(now, place, null)) {
        if (night.darkness !== "night") {
          continue;
        }
        const { start, end, moon } = night;
        const steps = Array.from({ length: 40 }, (_, index) => {
          const time = start.getTime() + ((end.getTime() - start.getTime()) * index) / 39;
          return getAltitude(Body.Moon, new Date(time), place);
        });
        // 月出月落以月面上緣與大氣折射計算，接近地平線的取樣不納入比較
        const up = steps.filter((altitude) => altitude > 0).length;
        const down = steps.filter((altitude) => altitude < -1).length;
        if (up > 1 && down > 1) {
          expect(moon.visibility, night.date).toBe("part");
        } else if (up === steps.length) {
          expect(moon.visibility, night.date).toBe("all");
        } else if (down === steps.length) {
          expect(moon.visibility, night.date).toBe("none");
        }
        expect(moon.illumination).toBeGreaterThanOrEqual(0);
        expect(moon.illumination).toBeLessThanOrEqual(1);
        visibilities.add(moon.visibility);
      }
    }
  }
  expect(visibilities).toEqual(new Set(["all", "part", "none"]));

  // 2027-01-22 滿月，2027-01-07 新月
  const getIllumination = (time: string) => {
    const [night] = getAuroraNights(new Date(time), HOBART, null);
    return night.darkness === "none" ? null : night.moon.illumination;
  };
  expect(getIllumination("2027-01-22T03:00:00Z")).toBeGreaterThan(0.98);
  expect(getIllumination("2027-01-07T03:00:00Z")).toBeLessThan(0.03);
});

test("night_moon_near_horizon_is_judged_at_middle", () => {
  // 天黑時月亮剛好在地平線附近，之後整晚都在天上，期間沒有月出或月落
  for (const [placeId, date] of [
    ["yellowknife", "2027-10-20"],
    ["hobart", "2027-08-18"],
    ["tromso", "2027-10-22"],
  ] as const) {
    const place = resolveAuroraPlace(placeId);
    const night = getAuroraNights(new Date(`${date}T00:00:00Z`), place, null).find(
      (item) => item.date === date,
    );
    if (night?.darkness !== "night") {
      throw new Error(`${placeId} 應有天黑的時段`);
    }
    const middle = new Date((night.start.getTime() + night.end.getTime()) / 2);
    expect(getAltitude(Body.Moon, middle, place), placeId).toBeGreaterThan(5);
    expect(night.moon.visibility, placeId).toBe("all");
  }
});

// 黃刀鎮 2026-12-29 下午 3 點，當晚約 18:22 天黑、隔天 08:57 天亮
const AFTERNOON = new Date("2026-12-29T22:00:00Z");

/** 從 from 起三天，每 3 小時都是同樣的 Kp */
function createSteadyKp(from: Date, kp: number, scale?: string) {
  const start = Math.floor(from.getTime() / (3 * HOUR)) * 3 * HOUR;
  return createKp(
    Array.from({ length: 28 }, (_, index) => [
      new Date(start + index * 3 * HOUR).toISOString().slice(0, 19),
      kp,
      scale,
    ]),
  );
}

/** 從 from 起，每小時的雲量依序重複；hours 是逐時預報的長度 */
function createWeather(from: Date, clouds: number[], hours = 60): WeatherForecast {
  const start = Math.floor(from.getTime() / HOUR) * HOUR;
  return {
    updatedAt: from,
    clouds: new Map(
      Array.from({ length: hours }, (_, index) => [
        start + index * HOUR,
        clouds[index % clouds.length],
      ]),
    ),
  };
}

type Sources = Parameters<typeof getAuroraNights>[3];

function getTonight(
  place: typeof YELLOWKNIFE,
  kp: number,
  { now = AFTERNOON, clouds = [10], ...sources }: Sources & { now?: Date; clouds?: number[] } = {},
) {
  const [night] = getAuroraNights(now, place, createSteadyKp(now, kp), {
    weather: createWeather(now, clouds),
    ...sources,
  });
  if (night.darkness === "none") {
    throw new Error("應有天黑的時段");
  }
  return night;
}

test("chance_follows_the_auroral_oval", () => {
  // 黃刀鎮的地磁緯度 68.5 度，平靜時極光帶就在頭頂；Kp 2 以下的極光通常很暗
  expect(getTonight(YELLOWKNIFE, 3)).toMatchObject({ chance: "good", reach: "overhead" });
  expect(getTonight(YELLOWKNIFE, 2.67)).toMatchObject({ chance: "good" });
  expect(getTonight(YELLOWKNIFE, 2.33)).toMatchObject({ chance: "fair", reach: "overhead" });

  // 皇后鎮在 52.6 度：Kp 2 的邊緣在 62 度，還差 9.4 度
  const summer = new Date("2026-12-29T03:00:00Z");
  const getQueenstown = (kp: number) => getTonight(QUEENSTOWN, kp, { now: summer });
  expect(getQueenstown(2)).toMatchObject({ chance: "slim", reach: "beyond" });
  expect(getQueenstown(2).distance).toBeCloseTo(9.4);
  expect(getQueenstown(5)).toMatchObject({ chance: "low", reach: "distant" });
  expect(getQueenstown(6)).toMatchObject({ chance: "fair", reach: "near" });
  expect(getQueenstown(7)).toMatchObject({ chance: "good", reach: "overhead" });

  // 沒有 Kp 時不下結論
  const [unknown] = getAuroraNights(AFTERNOON, YELLOWKNIFE, null);
  expect(unknown).toMatchObject({ chance: "unknown", reach: null, distance: null });
});

test("clouds_override_the_aurora", () => {
  // 整晚都在 70% 以上時會被雲擋住；離得太遠時，雲不是主要的原因
  expect(getTonight(YELLOWKNIFE, 4, { clouds: [80, 95] })).toMatchObject({
    chance: "cloudy",
    clouds: { rating: "poor", window: null, minCloud: 80, isPartial: false },
  });
  const summer = new Date("2026-12-29T03:00:00Z");
  expect(getTonight(QUEENSTOWN, 2, { now: summer, clouds: [90] }).chance).toBe("slim");

  // 雲有空隙或沒有預報時，最多只說有機會
  expect(getTonight(YELLOWKNIFE, 4, { clouds: [50] })).toMatchObject({
    chance: "fair",
    clouds: { rating: "mixed" },
  });
  expect(getTonight(YELLOWKNIFE, 4, { weather: null })).toMatchObject({
    chance: "fair",
    clouds: { rating: "unknown", window: null, minCloud: null, isPartial: false },
  });
});

test("chance_is_none_without_darkness", () => {
  const now = new Date("2027-06-21T10:00:00Z");
  const nights = getAuroraNights(now, TROMSO, createSteadyKp(now, 7, "G3"), {
    weather: createWeather(now, [0]),
  });
  expect(nights.map(({ darkness }) => darkness)).toEqual(["none", "none", "none"]);
  // 沒有 Kp、雲量與結論，頁面只說明不會天黑
  expect(nights[0]).toEqual({ date: "2027-06-21", darkness: "none" });
});

test("chance_uses_active_warnings", () => {
  const warn = (from: string, until: string) => ({
    warnings: [{ kp: 5, stormScale: "G1" as const, from: new Date(from), until: new Date(until) }],
  });
  // 有效期間和天黑的時段重疊
  expect(
    getTonight(YELLOWKNIFE, 2, warn("2026-12-29T20:00:00Z", "2026-12-30T06:00:00Z")),
  ).toMatchObject({
    chance: "good",
    kp: { max: 5, stormScale: "G1", isPartial: false, source: "warning" },
  });
  // 天黑前就結束
  expect(
    getTonight(YELLOWKNIFE, 2, warn("2026-12-29T20:00:00Z", "2026-12-29T23:00:00Z")).kp,
  ).toEqual({ max: 2, stormScale: null, isPartial: false });
  // 預報已經比預警高
  expect(
    getTonight(YELLOWKNIFE, 6, warn("2026-12-29T20:00:00Z", "2026-12-30T06:00:00Z")).kp,
  ).toEqual({ max: 6, stormScale: null, isPartial: false });

  // 正在天黑時，也看每分鐘的推估；還沒天黑時不看
  const peak = { time: AFTERNOON, kp: 5.33, stormScale: "G1" as const };
  const nowcast = { ...peak, peak };
  expect(getTonight(YELLOWKNIFE, 2, { nowcast }).kp).toMatchObject({ max: 2 });
  const midnight = new Date("2026-12-30T07:00:00Z");
  expect(getTonight(YELLOWKNIFE, 2, { now: midnight, nowcast }).kp).toMatchObject({
    max: 5.33,
    stormScale: "G1",
    source: "nowcast",
  });
});

test("nights_include_clouds", () => {
  // 前 6 小時多雲，之後 4 小時晴朗，再多雲
  const now = new Date("2026-12-30T01:00:00Z");
  const clouds = [...Array(6).fill(90), ...Array(4).fill(5), ...Array(50).fill(90)] as number[];
  const { clouds: tonight } = getTonight(YELLOWKNIFE, 3, { now, clouds });
  expect(tonight).toMatchObject({ rating: "good", isPartial: false });
  expect(tonight.window).toEqual({
    start: new Date("2026-12-30T07:00:00Z"),
    end: new Date("2026-12-30T11:00:00Z"),
    cloud: 5,
  });

  // 逐時預報只到第三晚的一半
  const nights = getAuroraNights(now, YELLOWKNIFE, createSteadyKp(now, 3), {
    weather: createWeather(now, [10], 58),
  });
  expect(nights.map((night) => night.darkness !== "none" && night.clouds.isPartial)).toEqual([
    false,
    false,
    true,
  ]);
});
