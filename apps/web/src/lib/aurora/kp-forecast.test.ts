import { expect, test } from "vite-plus/test";

import { getCurrentKp, getPeakKp, parseKpForecast } from "@/lib/aurora/kp-forecast.server";

import { samples } from "../../../e2e/fixtures/aurora-sources";

// 2026-12-28 05:31 UTC 取自 NOAA 的真實預報，其中 12 月 23、24 日有磁暴
const SAMPLE = samples.kpForecast;

function createRecord(
  time: string,
  kp: number,
  observed = "observed",
  scale: string | null = null,
) {
  return { time_tag: time, kp, observed, noaa_scale: scale };
}

test("kp_forecast_is_parsed_with_time_and_scale", () => {
  const periods = parseKpForecast(SAMPLE);
  expect(periods).toHaveLength(81);

  // 來源的時刻沒有時區標記，但代表世界時，每筆 3 小時
  expect(periods[0]).toEqual({
    start: new Date("2026-12-21T00:00:00Z"),
    end: new Date("2026-12-21T03:00:00Z"),
    kp: 2.33,
    status: "observed",
    stormScale: null,
  });
  // 等級以來源為準：Kp 4.67 已是 G1，5.67 是 G2
  const storms = periods.filter(({ stormScale }) => stormScale);
  expect(storms.map(({ kp, stormScale }) => [kp, stormScale])).toEqual([
    [4.67, "G1"],
    [5.67, "G2"],
    [4.67, "G1"],
    [4.67, "G1"],
    [5.33, "G1"],
    [5.67, "G2"],
  ]);
  expect(new Set(periods.map(({ status }) => status))).toEqual(
    new Set(["observed", "estimated", "predicted"]),
  );

  // 目前是涵蓋現在的那一筆，跨到下一個時段才換
  const getStart = (time: string, source = periods) =>
    getCurrentKp(source, new Date(time))?.start.toISOString();
  expect(getStart("2026-12-28T05:59:59Z")).toBe("2026-12-28T03:00:00.000Z");
  expect(getStart("2026-12-28T06:00:00Z")).toBe("2026-12-28T06:00:00.000Z");

  // 沒有涵蓋現在的那一筆時，取最近一筆已觀測的，不取推估的；結束超過 6 小時就不算目前
  const withGap = parseKpForecast([
    createRecord("2026-12-28T00:00:00", 3),
    createRecord("2026-12-28T03:00:00", 4, "estimated"),
    createRecord("2026-12-28T12:00:00", 2, "predicted"),
  ]);
  expect(getStart("2026-12-28T08:00:00Z", withGap)).toBe("2026-12-28T00:00:00.000Z");
  expect(getStart("2026-12-28T09:00:00Z", withGap)).toBe("2026-12-28T00:00:00.000Z");
  expect(getStart("2026-12-28T09:00:01Z", withGap)).toBeUndefined();
  expect(getStart("2026-12-27T23:00:00Z", withGap)).toBeUndefined();

  // 最高值只看與範圍重疊的時段；同樣高時取最早的
  const getPeakStart = (from: string, to: string) =>
    getPeakKp(periods, new Date(from), new Date(to))?.start.toISOString();
  expect(getPeakStart("2026-12-24T05:59:00Z", "2026-12-24T20:00:00Z")).toBe(
    "2026-12-24T03:00:00.000Z",
  );
  expect(getPeakStart("2026-12-24T06:00:00Z", "2026-12-24T18:00:00Z")).toBe(
    "2026-12-24T15:00:00.000Z",
  );
  expect(getPeakStart("2026-12-31T03:00:00Z", "2027-01-01T00:00:00Z")).toBeUndefined();

  const invalid: [string, unknown][] = [
    ["不是陣列", { message: "error" }],
    ["沒有資料", []],
    ["舊的二維陣列格式", [["time_tag", "kp", "observed", "noaa_scale"]]],
    ["Kp 超過 9", [createRecord("2026-12-28T00:00:00", 9.33)]],
    ["Kp 是文字", [{ ...createRecord("2026-12-28T00:00:00", 1), kp: "1.00" }]],
    ["時刻不是日期", [createRecord("2026-13-28T00:00:00", 1)]],
    ["狀態不認得", [createRecord("2026-12-28T00:00:00", 1, "unknown")]],
    ["等級不認得", [createRecord("2026-12-28T00:00:00", 5, "observed", "G6")]],
    // 時段沒有依序或重疊時，目前與最高值都不可信
    ["時段重複", [createRecord("2026-12-28T00:00:00", 1), createRecord("2026-12-28T00:00:00", 2)]],
  ];
  for (const [reason, body] of invalid) {
    expect(() => parseKpForecast(body), reason).toThrow();
  }
});
