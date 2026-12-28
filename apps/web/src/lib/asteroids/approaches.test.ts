import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { createApproachLoader, parseApproaches } from "@/lib/asteroids/approaches.server";
import {
  estimateDiameter,
  hasWideRange,
  getTimePrecision,
  isClearOfEarth,
  LUNAR_DISTANCE_KM,
  roundDiameter,
} from "@/lib/asteroids/asteroid";

import { createApproachResponse } from "../../../e2e/fixtures/asteroid-source";

const NOW = new Date("2026-12-28T14:33:00Z");
const HOUR = 3_600_000;

const fetchMock = vi.fn<typeof fetch>();

function hoursLater(hours: number) {
  return new Date(NOW.getTime() + hours * HOUR);
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  // 失敗時會記錄原因，測試中不輸出
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("approaches_are_parsed_with_uncertainty", async () => {
  const body = createApproachResponse(NOW);
  const approaches = parseApproaches(body);
  const find = (designation: string) =>
    approaches.find((approach) => approach.designation === designation)!;
  expect(approaches).toHaveLength(11);

  // 來源的 12:24 是 TDB，換算成世界時早 69 秒，再四捨五入到分鐘
  const next = approaches[0];
  expect(next).toMatchObject({
    designation: "2026 YP2",
    name: "2026 YP2",
    time: new Date("2026-12-29T12:23:00Z"),
    timeUncertaintyMinutes: 1,
  });
  expect(next.speedKmPerSecond).toBeCloseTo(14.637, 3);
  // 0.00277286868 天文單位；1.08 個月球距離
  expect(next.distanceKm.nominal).toBeCloseTo(414_815, -1);
  expect(next.distanceKm.nominal / LUNAR_DISTANCE_KM).toBeCloseTo(1.079, 3);
  expect(hasWideRange(next.distanceKm)).toBe(false);
  expect(getTimePrecision(next)).toBe("exact");

  // 誤差 9 分鐘仍寫到分鐘；7 天 17 小時 14 分只寫日期，距離寫範圍
  expect(find("2026 XP5").timeUncertaintyMinutes).toBe(9);
  expect(getTimePrecision(find("2026 XP5"))).toBe("exact");
  expect(getTimePrecision({ timeUncertaintyMinutes: 30 })).toBe("approximate");
  const uncertain = find("2014 BP");
  expect(uncertain.timeUncertaintyMinutes).toBe((7 * 24 + 17) * 60 + 14);
  expect(getTimePrecision(uncertain)).toBe("day");
  expect(hasWideRange(uncertain.distanceKm)).toBe(true);
  expect(uncertain.distanceKm.min / LUNAR_DISTANCE_KM).toBeCloseTo(8.63, 2);
  expect(uncertain.distanceKm.max / LUNAR_DISTANCE_KM).toBeCloseTo(97.1, 1);

  // 有編號的小行星只留暫定編號；有名字的使用名字
  expect(find("893859").name).toBe("2016 VO1");
  const row = [...body.data[0]];
  row[0] = "99942";
  row[11] = " 99942 Apophis (2004 MN4)";
  expect(parseApproaches({ ...body, data: [row] })[0].name).toBe("Apophis");

  // 沒有絕對星等時不估計大小
  row[10] = null as never;
  expect(parseApproaches({ ...body, data: [row] })[0].diameterMeters).toBeNull();

  // 5 個標準差都在地球半徑之外才說不會撞上，來源的下限只有 3 個
  expect(approaches.every(isClearOfEarth)).toBe(true);
  expect(isClearOfEarth({ distanceKm: { nominal: 90_000, min: 5000, max: 200_000 } })).toBe(false);
  expect(isClearOfEarth({ distanceKm: { nominal: 59_800, min: 6388, max: 120_000 } })).toBe(false);
  // 5 個標準差的距離剛好是 7000 與 6000 公里
  expect(isClearOfEarth({ distanceKm: { nominal: 57_000, min: 27_000, max: 87_000 } })).toBe(true);
  expect(isClearOfEarth({ distanceKm: { nominal: 56_000, min: 26_000, max: 86_000 } })).toBe(false);

  // 欄位以名稱對應，順序改變也讀得到；沒有符合的資料時來源省略 fields 與 data
  const reversed = {
    ...body,
    fields: [...body.fields].reverse(),
    data: body.data.map((values) => [...values].reverse()),
  };
  expect(parseApproaches(reversed)).toEqual(approaches);
  expect(parseApproaches({ signature: body.signature, count: 0 })).toEqual([]);

  // 可能撞上的，最近距離會是 0
  const grazing = [...body.data[0]];
  grazing[5] = "0";
  expect(parseApproaches({ ...body, data: [grazing] })[0].distanceKm.min).toBe(0);

  // 格式不符時視為失敗，不能當成沒有小行星
  expect(() => parseApproaches({ ...body, fields: body.fields.slice(1) })).toThrow();
  expect(() => parseApproaches({ signature: body.signature, count: 3 })).toThrow();
  expect(() =>
    parseApproaches({ ...body, signature: { ...body.signature, version: "2.0" } }),
  ).toThrow(/version/);
  const [broken] = body.data.map((values) => [...values]);
  broken[4] = "";
  expect(() => parseApproaches({ ...body, data: [broken] })).toThrow();

  // 已經過去的不列，也不必重新請求
  fetchMock.mockImplementation(async () => Response.json(body));
  const getApproaches = createApproachLoader();
  expect((await getApproaches(NOW))!.approaches).toHaveLength(11);
  const later = await getApproaches(new Date("2026-12-29T12:24:00Z"));
  expect(later!.approaches[0].designation).toBe("2026 XO9");
});

test("size_is_shown_as_range", () => {
  // https://cneos.jpl.nasa.gov/tools/ast_size_est.html 的對照表，反照率 0.25 與 0.05，單位是公里。
  // 表只有兩位有效數字，而且比同一頁的公式大約 2%，因此容許 5% 的差異
  const table = [
    [27, 0.011, 0.024],
    [26.5, 0.014, 0.03],
    [25, 0.027, 0.06],
    [24, 0.043, 0.096],
    [22, 0.11, 0.24],
    [20, 0.27, 0.6],
    [17, 1.1, 2.4],
  ];
  for (const [magnitude, min, max] of table) {
    const diameter = estimateDiameter(magnitude);
    expect(Math.abs(diameter.min / 1000 / min - 1), `H ${magnitude}`).toBeLessThan(0.05);
    expect(Math.abs(diameter.max / 1000 / max - 1), `H ${magnitude}`).toBeLessThan(0.05);
  }

  // 顯示的數字不比估計更精確
  expect([9.8, 21.9, 172, 1534].map(roundDiameter)).toEqual([10, 22, 170, 1500]);
  expect(roundDiameter(0.4)).toBe(1);
});

test("source_is_requested_once", async () => {
  const release: (() => void)[] = [];
  let active = 0;
  let maxActive = 0;
  fetchMock.mockImplementation(async () => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    await new Promise<void>((resolve) => release.push(resolve));
    active -= 1;
    return Response.json(createApproachResponse(NOW));
  });
  const getApproaches = createApproachLoader();

  // 還沒有資料時同時進來的請求等第一個完成，不另外請求
  const pending = Promise.all([getApproaches(NOW), getApproaches(NOW), getApproaches(NOW)]);
  await vi.waitFor(() => expect(release).toHaveLength(1));
  await new Promise((resolve) => setTimeout(resolve, 150));
  release[0]();
  for (const data of await pending) {
    expect(data!.approaches).toHaveLength(11);
    expect(data!.updatedAt).toEqual(NOW);
  }
  await getApproaches(hoursLater(11.9));
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(maxActive).toBe(1);

  const [url, init] = fetchMock.mock.calls[0];
  const { hostname, searchParams } = new URL(String(url));
  expect(hostname).toBe("ssd-api.jpl.nasa.gov");
  // 網址不含每次都不同的日期，邊緣快取才會命中；加號要編碼，否則會變成空格
  expect(searchParams.get("date-min")).toBe("now");
  expect(searchParams.get("date-max")).toBe("+60");
  expect(searchParams.get("dist-max")).toBe("10LD");
  expect(new Headers(init!.headers).get("User-Agent")).toMatch(
    /^Skywell\/[\d.]+ \(\+https:\/\/github\.com\/.+\)$/,
  );
  expect(init).toMatchObject({
    cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 12 * 3600, "400-599": 0 } },
  });

  // 過期後更新一次；失敗時沿用舊資料，冷卻期間不重試
  fetchMock.mockImplementation(async () => new Response("Too many requests", { status: 429 }));
  expect((await getApproaches(hoursLater(12)))!.updatedAt).toEqual(NOW);
  expect((await getApproaches(hoursLater(12.05)))!.updatedAt).toEqual(NOW);
  expect(fetchMock).toHaveBeenCalledTimes(2);
  // 太舊的名單會漏掉後來才發現的小行星，不再使用
  expect(await getApproaches(hoursLater(24 * 8))).toBeNull();

  // 一開始就失敗時，等待中的請求也不會接著再試
  fetchMock.mockClear();
  const getNothing = createApproachLoader();
  expect(await Promise.all([getNothing(NOW), getNothing(NOW)])).toEqual([null, null]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
