import { Body, Observer } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { getHorizontalPosition } from "@/lib/astronomy/tonight.server";
import { parseKpForecast } from "@/lib/aurora/kp-forecast.server";
import { getAuroraNights } from "@/lib/aurora/nights.server";
import { resolveAuroraPlace } from "@/lib/aurora/places";
import { getStormScale } from "@/lib/aurora/space-weather.server";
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
    // 天黑後只剩 8 分鐘
    ["2027-03-20T18:00:00", 7, "G3"],
    ["2027-03-20T21:00:00", 3.33],
    ["2027-03-21T00:00:00", 6, "G2"],
    ["2027-03-21T03:00:00", 4],
    // 只到天亮前 4 分鐘
    ["2027-03-21T06:00:00", 9, "G5"],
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
    { max: 6, stormScale: "G2", source: "forecast", isPartial: false },
    // 預報只到這一晚的半夜
    { max: 2.67, stormScale: null, source: "forecast", isPartial: true },
    null,
  ]);
  // 進行中的夜晚只看還沒過去的部分
  expect(getKp("2027-03-21T03:30:00Z")[0]).toEqual({
    max: 4,
    stormScale: null,
    source: "forecast",
    isPartial: false,
  });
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
function createSteadyKp(from: Date, kp: number) {
  const start = Math.floor(from.getTime() / (3 * HOUR)) * 3 * HOUR;
  return createKp(
    Array.from({ length: 28 }, (_, index) => [
      new Date(start + index * 3 * HOUR).toISOString().slice(0, 19),
      kp,
      getStormScale(kp) ?? undefined,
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
  // 固定的 Kp，或逐段的預報
  kp: number | ReturnType<typeof createKp>,
  { now = AFTERNOON, clouds = [10], ...sources }: Sources & { now?: Date; clouds?: number[] } = {},
) {
  const periods = typeof kp === "number" ? createSteadyKp(now, kp) : kp;
  const [night] = getAuroraNights(now, place, periods, {
    weather: createWeather(now, clouds),
    ...sources,
  });
  if (night.darkness === "none") {
    throw new Error("應有天黑的時段");
  }
  return night;
}

// 皇后鎮 2026-12-29 傍晚，當晚約 22:57 天黑、隔天 04:34 天亮
const SUMMER = new Date("2026-12-29T03:00:00Z");

test("chance_follows_the_auroral_oval", () => {
  // 黃刀鎮的地磁緯度 68.5 度，平靜時極光帶就在頭頂；Kp 2 以下的極光通常很暗
  expect(getTonight(YELLOWKNIFE, 3)).toMatchObject({ chance: "good", best: { kp: { max: 3 } } });
  // 以畫面上的整數判斷：2.67 寫成 3，2.33 寫成 2
  expect(getTonight(YELLOWKNIFE, 2.67).chance).toBe("good");
  expect(getTonight(YELLOWKNIFE, 2.33).chance).toBe("fair");

  // 皇后鎮在 52.6 度：Kp 2 的邊緣在 62 度，還差 9.4 度
  const getChance = (kp: number, clouds = [10]) =>
    getTonight(QUEENSTOWN, kp, { now: SUMMER, clouds }).chance;
  expect([2, 3, 4, 5, 6, 7].map((kp) => getChance(kp))).toEqual([
    "slim",
    "slim",
    "low",
    "low",
    "fair",
    "good",
  ]);
  // 太遠時，有沒有雲都一樣
  expect(getChance(2, [90])).toBe("slim");

  // 沒有 Kp 時不下結論
  const [unknown] = getAuroraNights(AFTERNOON, YELLOWKNIFE, null);
  expect(unknown).toMatchObject({ chance: "unknown", best: null, kp: null });
});

test("best_stretch_compares_kp_and_clouds_hour_by_hour", () => {
  // 班夫 2026-12-29 晚上約 19:05 天黑、隔天 08:24 天亮（全年 UTC-6）；
  // 先是 Kp 5 但全陰，隔天 06:00（12 時 UTC）放晴時 Kp 只剩 1.67
  const banff = resolveAuroraPlace("banff");
  const now = new Date("2026-12-30T00:00:00Z");
  const kp = createKp([
    ["2026-12-30T00:00:00", 5, "G1"],
    ["2026-12-30T03:00:00", 5, "G1"],
    ["2026-12-30T06:00:00", 5, "G1"],
    ["2026-12-30T09:00:00", 5, "G1"],
    ["2026-12-30T12:00:00", 1.67],
    ["2026-12-30T15:00:00", 1.67],
  ]);
  const clearsLate = [...Array(12).fill(100), ...Array(48).fill(5)] as number[];
  const mismatch = getTonight(banff, kp, { now, clouds: clearsLate });
  expect(mismatch.chance).toBe("cloudy");
  // 寫的是 Kp 夠高的那一段，以及那時的雲量
  expect(mismatch.best).toMatchObject({
    end: new Date("2026-12-30T12:00:00Z"),
    isWholeNight: false,
    kp: { max: 5, stormScale: "G1" },
    cloud: 100,
  });
  expect(mismatch.kp).toMatchObject({ max: 5 });

  // Kp 還高的時候就放晴
  const clearsEarly = [...Array(9).fill(100), ...Array(51).fill(5)] as number[];
  expect(getTonight(banff, kp, { now, clouds: clearsEarly })).toMatchObject({
    chance: "good",
    best: {
      start: new Date("2026-12-30T09:00:00Z"),
      end: new Date("2026-12-30T12:00:00Z"),
      kp: { max: 5 },
      cloud: 5,
    },
  });

  // 逐時的預報沒有準到一小時，好的時段不到兩小時就不說很有機會；前後 Kp 也夠高、雲只有空隙的時段一起算
  const getBreak = (clouds: number[]) =>
    getTonight(YELLOWKNIFE, 4, {
      now,
      clouds: [...Array(9).fill(100), ...clouds, ...Array(60).fill(100)] as number[],
    });
  expect(getBreak([50, 5, 50])).toMatchObject({
    chance: "fair",
    best: {
      start: new Date("2026-12-30T09:00:00Z"),
      end: new Date("2026-12-30T12:00:00Z"),
      cloud: 35,
    },
  });
  expect(getBreak([5, 5]).chance).toBe("good");
  // 一樣長時取最早的一段
  expect(getBreak([5, 5, 100, 5, 5]).best).toMatchObject({
    start: new Date("2026-12-30T09:00:00Z"),
  });
  // 傍晚的磁暴只剩一小時多，之後整晚都很暗：不能寫成整晚差不多
  const fading = createKp([
    ["2026-12-30T00:00:00", 5, "G1"],
    ...["03", "06", "09", "12"].map((hour): [string, number] => [`2026-12-30T${hour}:00:00`, 1]),
  ]);
  expect(getTonight(YELLOWKNIFE, fading, { now: new Date("2026-12-30T01:42:00Z") })).toMatchObject({
    chance: "fair",
    best: { isWholeNight: false, end: new Date("2026-12-30T03:00:00Z"), kp: { max: 5 } },
  });
  // 開頭不到半小時的併入下一個小時，以下一個小時的雲量為準
  expect(
    getTonight(YELLOWKNIFE, 4, {
      now: new Date("2026-12-30T01:42:00Z"),
      clouds: [100, ...Array(59).fill(5)] as number[],
    }).best,
  ).toMatchObject({ isWholeNight: true, cloud: 5 });

  // 整晚都一樣時不必挑時段
  const steady = getTonight(YELLOWKNIFE, 3);
  expect(steady.best).toMatchObject({ isWholeNight: true, cloud: 10 });
  expect(steady.darkness === "night" && steady.best!.start).toEqual(
    steady.darkness === "night" && steady.start,
  );
});

test("clouds_override_the_aurora", () => {
  // 整晚都在 70% 以上時會被雲擋住
  expect(getTonight(YELLOWKNIFE, 4, { clouds: [80, 95] })).toMatchObject({
    chance: "cloudy",
    best: { isWholeNight: true },
    cloud: { average: expect.closeTo(88, -1), isPartial: false },
  });
  // 磁暴只在前半夜，後半夜也是陰天：說明整晚都有雲，不單獨挑前半夜
  const now = new Date("2026-12-30T00:00:00Z");
  const evening = createKp([
    ["2026-12-30T00:00:00", 5, "G1"],
    ["2026-12-30T03:00:00", 5, "G1"],
    ["2026-12-30T06:00:00", 1],
    ["2026-12-30T09:00:00", 1],
    ["2026-12-30T12:00:00", 1],
  ]);
  expect(getTonight(YELLOWKNIFE, evening, { now, clouds: [90] })).toMatchObject({
    chance: "cloudy",
    best: { isWholeNight: true, kp: { max: 5 }, cloud: 90 },
  });

  // 不到 30% 才算晴朗，70% 起算被擋住；有空隙或沒有預報時，最多只說有機會
  const getChance = (cloud: number) => getTonight(YELLOWKNIFE, 4, { clouds: [cloud] }).chance;
  expect([29, 30, 69, 70].map(getChance)).toEqual(["good", "fair", "fair", "cloudy"]);
  expect(getTonight(YELLOWKNIFE, 4, { weather: null })).toMatchObject({
    chance: "fair",
    best: { isWholeNight: true, cloud: null },
    cloud: null,
  });
});

test("chance_needs_enough_of_a_forecast", () => {
  // 天黑時段大約 00:22 到 14:57（UTC）。Kp 只涵蓋不到一半時不下結論
  const now = new Date("2026-12-30T00:00:00Z");
  const early = createKp([["2026-12-30T00:00:00", 5, "G1"]]);
  expect(getTonight(YELLOWKNIFE, early, { now })).toMatchObject({
    chance: "unknown",
    best: null,
    kp: { max: 5, isPartial: true },
  });
  const most = createKp(
    ["00", "03", "06", "09"].map((hour) => [`2026-12-30T${hour}:00:00`, 5, "G1"]),
  );
  expect(getTonight(YELLOWKNIFE, most, { now })).toMatchObject({
    chance: "good",
    kp: { isPartial: true },
  });

  // 雲量只知道前幾小時：不管已知的是晴是陰，都不能當成整晚
  const getPartial = (clouds: number[], hours: number, kp: Parameters<typeof getTonight>[1] = 4) =>
    getTonight(YELLOWKNIFE, kp, { now, weather: createWeather(now, clouds, hours) });
  for (const cloud of [100, 10]) {
    expect(getPartial([cloud], 5), `${cloud}%`).toMatchObject({
      chance: "unknown",
      best: null,
      cloud: { average: cloud, isPartial: true },
    });
  }
  // 逐時預報還沒到這一晚，和完全取不到雲量不同
  const later = { updatedAt: now, clouds: new Map([[now.getTime() - 24 * HOUR, 10]]) };
  expect(getTonight(YELLOWKNIFE, 4, { now, weather: later })).toMatchObject({
    chance: "unknown",
    cloud: null,
  });
  // 離極光帶太遠時，不必等雲量
  expect(getTonight(QUEENSTOWN, 2, { now: SUMMER, weather: later }).chance).toBe("slim");

  // 知道的超過一半、又都是陰天：說明都有雲，寫整晚最高的 Kp
  expect(getPartial([100], 9)).toMatchObject({
    chance: "cloudy",
    best: { isWholeNight: true, kp: { max: 4 }, cloud: 100 },
    cloud: { isPartial: true },
  });
  // Kp 也沒有涵蓋整晚時，雲量仍以整晚計算：14 個半小時裡只知道 6 個半小時
  expect(getPartial([100], 7, most).chance).toBe("unknown");
  // 班夫前半夜太平靜、之後才有磁暴，但那時的雲量還不知道：不能說哪一段最有機會
  const rising = createKp([
    ["2026-12-30T00:00:00", 1],
    ["2026-12-30T03:00:00", 3],
    ["2026-12-30T06:00:00", 1],
    ["2026-12-30T09:00:00", 5, "G1"],
    ["2026-12-30T12:00:00", 5, "G1"],
  ]);
  const evening = [...Array(3).fill(20), ...Array(3).fill(90), ...Array(3).fill(20)] as number[];
  expect(
    getTonight(resolveAuroraPlace("banff"), rising, {
      now,
      weather: createWeather(now, evening, 9),
    }).chance,
  ).toBe("unknown");
});

test("chance_is_none_without_darkness", () => {
  const now = new Date("2027-06-21T10:00:00Z");
  const nights = getAuroraNights(now, TROMSO, createSteadyKp(now, 7), {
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
  const evening = warn("2026-12-29T20:00:00Z", "2026-12-30T06:00:00Z");
  // 預警只代表可能達到：離極光帶遠的地方由機會很小變成有機會，但不會只因為預警就說很有機會
  const banff = resolveAuroraPlace("banff");
  expect(getTonight(banff, 2).chance).toBe("slim");
  expect(getTonight(banff, 2, evening)).toMatchObject({
    chance: "fair",
    kp: { max: 5, stormScale: "G1", isPartial: false, source: "warning" },
    best: {
      isWholeNight: false,
      end: new Date("2026-12-30T06:00:00Z"),
      kp: { max: 5, source: "warning" },
    },
  });
  // 極光帶就在頭頂的地方，預警結束後雖然也是有機會，但很暗，不能接成同一段
  expect(getTonight(YELLOWKNIFE, 2, evening)).toMatchObject({
    chance: "fair",
    best: {
      isWholeNight: false,
      end: new Date("2026-12-30T06:00:00Z"),
      kp: { max: 5, source: "warning" },
    },
  });
  // 預報本身就夠高時，預警不會讓機會變低
  expect(getTonight(YELLOWKNIFE, 3, evening).chance).toBe("good");

  // 天黑前就結束；天黑大約在 00:22（UTC），只重疊幾分鐘也不算
  const forecastOnly = { max: 2, stormScale: null, source: "forecast", isPartial: false };
  for (const until of ["2026-12-29T23:00:00Z", "2026-12-30T00:30:00Z"]) {
    const night = getTonight(YELLOWKNIFE, 2, warn("2026-12-29T20:00:00Z", until));
    expect(night, until).toMatchObject({ chance: "fair", kp: forecastOnly });
  }
  // 天亮後才開始
  expect(
    getTonight(YELLOWKNIFE, 2, warn("2026-12-30T17:00:00Z", "2026-12-31T06:00:00Z")).kp,
  ).toEqual(forecastOnly);
  // 預報已經比預警高
  expect(getTonight(YELLOWKNIFE, 6, evening).kp).toEqual({
    max: 6,
    stormScale: "G2",
    source: "forecast",
    isPartial: false,
  });

  // 目前的 3 小時已經累積一小時以上時，實際的推估比預警可靠
  const time = new Date("2026-12-30T07:10:00Z");
  const calm = { time, kp: 1.67, stormScale: null };
  const current = { ...warn("2026-12-30T00:00:00Z", "2026-12-30T09:00:00Z"), now: time };
  expect(getTonight(banff, 2, { ...current, nowcast: { ...calm, peak: calm } })).toMatchObject({
    chance: "slim",
    kp: { max: 2, source: "forecast" },
  });
  expect(getTonight(banff, 2, current).chance).toBe("fair");
  // 下一個 3 小時還沒有推估，預警仍然有效；快換時段時也一樣
  const long = warn("2026-12-30T00:00:00Z", "2026-12-30T12:00:00Z");
  for (const minute of ["10", "50"]) {
    const night = getTonight(banff, 2, {
      ...long,
      now: new Date(`2026-12-30T08:${minute}:00Z`),
      nowcast: { ...calm, peak: calm },
    });
    expect(night.best?.end, minute).toEqual(new Date("2026-12-30T12:00:00Z"));
    expect(night.best?.kp.source, minute).toBe("warning");
  }
  // 剛換到新的 3 小時，推估還沒累積起來，仍要看預警
  const early = { ...current, now: new Date("2026-12-30T06:20:00Z") };
  expect(getTonight(banff, 2, { ...early, nowcast: { ...calm, peak: calm } }).chance).toBe("fair");
});

test("live_estimate_counts_for_the_current_period", () => {
  const peak = { time: AFTERNOON, kp: 5.33, stormScale: "G1" as const };
  const nowcast = { ...peak, peak };
  // 還沒天黑時不看
  expect(getTonight(YELLOWKNIFE, 2, { nowcast }).kp).toMatchObject({ max: 2 });

  // 07:00（UTC）是 06 到 09 時的時段，09 時以後回到預報
  const night = getTonight(YELLOWKNIFE, 2, { now: new Date("2026-12-30T07:00:00Z"), nowcast });
  expect(night).toMatchObject({
    chance: "good",
    kp: { max: 5.33, stormScale: "G1", source: "nowcast" },
    best: {
      start: new Date("2026-12-30T07:00:00Z"),
      end: new Date("2026-12-30T09:00:00Z"),
      kp: { source: "nowcast" },
    },
  });
  // 時段快結束時，至少再算一小時；不到兩小時就不說很有機會
  expect(
    getTonight(YELLOWKNIFE, 2, { now: new Date("2026-12-30T08:50:00Z"), nowcast }),
  ).toMatchObject({ chance: "fair", kp: { max: 5.33, source: "nowcast" } });
});

test("best_stretch_knows_its_moonlight", () => {
  // 只有最好的一段裡月亮在不在天上；和逐分鐘的仰角比對
  const seen = new Set<string>();
  for (let day = 0; day < 28; day += 2) {
    for (const hour of [2, 6, 10]) {
      const now = new Date(Date.UTC(2027, 0, 5 + day, 0));
      const clouds = Array.from({ length: 48 }, (_, index) =>
        index >= hour && index < hour + 3 ? 0 : 100,
      );
      const { best } = getTonight(YELLOWKNIFE, 4, { now, clouds });
      const { start, end, moon } = best!;
      const altitudes = Array.from({ length: 60 }, (_, index) => {
        const time = start.getTime() + ((end.getTime() - start.getTime()) * (index + 0.5)) / 60;
        return getAltitude(Body.Moon, new Date(time), YELLOWKNIFE);
      });
      // 月出月落以月面上緣計算，接近地平線的不比較
      if (altitudes.some((altitude) => Math.abs(altitude) < 1)) continue;
      const up = altitudes.filter((altitude) => altitude > 0).length;
      let expected = "part";
      if (up === 60) expected = "all";
      if (up === 0) expected = "none";
      expect(moon, now.toISOString()).toBe(expected);
      seen.add(moon);
    }
  }
  expect(seen.has("all") && seen.has("none")).toBe(true);

  // 阿爾塔 2027-03-24 的長夜裡，月亮只有兩小時在天上
  const alta = resolveAuroraPlace("alta");
  const now = new Date("2027-03-24T12:00:00Z");
  expect(getTonight(alta, 4, { now })).toMatchObject({
    moon: { visibility: "part" },
    best: { isWholeNight: true, moon: "part" },
  });
});

test("nights_include_clouds", () => {
  // 前 6 小時多雲，之後 4 小時晴朗，再多雲
  const now = new Date("2026-12-30T01:00:00Z");
  const clouds = [...Array(6).fill(90), ...Array(4).fill(5), ...Array(50).fill(90)] as number[];
  const tonight = getTonight(YELLOWKNIFE, 3, { now, clouds });
  expect(tonight).toMatchObject({
    chance: "good",
    best: {
      start: new Date("2026-12-30T07:00:00Z"),
      end: new Date("2026-12-30T11:00:00Z"),
      cloud: 5,
    },
    cloud: { isPartial: false },
  });

  // 逐時預報只到第三晚的一半
  const nights = getAuroraNights(now, YELLOWKNIFE, createSteadyKp(now, 3), {
    weather: createWeather(now, [10], 58),
  });
  expect(nights.map((night) => night.darkness !== "none" && night.cloud?.isPartial)).toEqual([
    false,
    false,
    true,
  ]);
});
