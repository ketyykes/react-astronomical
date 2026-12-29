import { describe, expect, test } from "vite-plus/test";

import {
  getActiveWarnings,
  parseNowcast,
  parseWarnings,
  selectNowcast,
} from "./space-weather.server";

const NOW = new Date("2026-12-29T09:20:00Z");

/** 每分鐘一筆的推估；values 是最後幾筆，由舊到新 */
const createEstimates = (values: number[], last = "2026-12-29T09:19:00") =>
  values.map((estimated_kp, index) => ({
    // 來源的時刻是世界時，但沒有時區標記
    time_tag: new Date(Date.parse(`${last}Z`) - (values.length - 1 - index) * 60_000)
      .toISOString()
      .slice(0, 19),
    kp_index: Math.round(estimated_kp),
    estimated_kp,
    kp: "2P",
  }));

const createMessage = (issued: string, lines: string[]) => ({
  product_id: "K05W",
  issue_datetime: issued,
  message: [
    "Space Weather Message Code: WARK05",
    "Serial Number: 2282",
    `Issue Time: ${issued}`,
    "",
    ...lines,
  ].join("\r\n"),
});

describe("目前的地磁活動", () => {
  test("nowcast_reads_the_latest_estimate", () => {
    const series = parseNowcast(createEstimates([4, ...Array(89).fill(2.33), 2.67, 2.67]));
    expect(selectNowcast(series, NOW)).toEqual({
      time: new Date("2026-12-29T09:19:00Z"),
      kp: 2.67,
      stormScale: null,
      peak: { time: new Date("2026-12-29T07:48:00Z"), kp: 4, stormScale: null },
    });
    expect(selectNowcast(parseNowcast(createEstimates([6, 5.33])), NOW)).toMatchObject({
      kp: 6,
      stormScale: "G2",
      peak: { kp: 6, stormScale: "G2" },
    });

    // 停更超過 30 分鐘就不算現在
    expect(
      selectNowcast(parseNowcast(createEstimates([2], "2026-12-29T08:49:00")), NOW),
    ).toBeNull();
    expect(selectNowcast(null, NOW)).toBeNull();
    expect(() => parseNowcast({ error: "maintenance" })).toThrow();
    expect(() => parseNowcast([])).toThrow();
    for (const broken of [
      { time_tag: "2026-12-29T09:19:00", estimated_kp: 12 },
      { time_tag: "2026-12-29T09:19:00", estimated_kp: "2.33" },
      { time_tag: "tomorrow", estimated_kp: 2 },
      { estimated_kp: 2 },
      null,
    ]) {
      expect(() => parseNowcast([broken]), JSON.stringify(broken)).toThrow();
    }
  });

  test("nowcast_survives_the_start_of_a_new_period", () => {
    // 推估是「這 3 小時到目前為止」：2026-12-29 的真實資料在 08:59 是 3.67，09:00 從 0 重新累積
    const getKp = (time: string, minutesIntoPeriod: number) => {
      const values = [...Array(180).fill(3.67), ...Array(minutesIntoPeriod).fill(0.33)];
      return selectNowcast(parseNowcast(createEstimates(values, time)), new Date(`${time}Z`))!.kp;
    };
    expect(getKp("2026-12-29T09:00:00", 1)).toBe(3.67);
    expect(getKp("2026-12-29T09:58:00", 59)).toBe(3.67);
    // 累積超過一小時就看新的時段
    expect(getKp("2026-12-29T10:05:00", 66)).toBe(0.33);
  });

  test("storm_scale_follows_noaa", () => {
    // 4.67 是 5-，已經是 G1；8.67 是 9-，仍是 G4
    const getScale = (kp: number) =>
      selectNowcast(parseNowcast(createEstimates([kp])), NOW)!.stormScale;
    expect([4.33, 4.67, 5.67, 6.67, 7.67, 8.67, 9].map(getScale)).toEqual([
      null,
      "G1",
      "G2",
      "G3",
      "G4",
      "G4",
      "G5",
    ]);
  });
});

describe("NOAA 的預警", () => {
  test("warnings_keep_the_latest_of_each_level", () => {
    const warnings = parseWarnings([
      createMessage("2026-12-29 06:50:58.437", [
        "WARNING: Geomagnetic K-index of 5 expected ",
        "Valid From: 2026 Dec 29 0650 UTC",
        "Valid To: 2026 Dec 29 1500 UTC",
      ]),
      // 同一級較早的一則，已經被上面取代
      createMessage("2026-12-29 02:00:00.000", [
        "WARNING: Geomagnetic K-index of 5 expected",
        "Valid From: 2026 Dec 29 0200 UTC",
        "Valid To: 2026 Dec 30 2100 UTC",
      ]),
      createMessage("2026-12-29 05:00:00.000", [
        "EXTENDED WARNING: Geomagnetic K-index of 4 expected",
        "Extension to Serial Number: 5472",
        "Valid From: 2026 Dec 28 1332 UTC",
        "Now Valid Until: 2026 Dec 29 2100 UTC",
      ]),
      createMessage("2026-12-29 04:00:00.000", [
        "CANCEL WARNING: Geomagnetic K-index of 6 expected",
        "Cancel Serial Number: 675",
      ]),
      createMessage("2026-12-29 03:00:00.000", [
        "WARNING: Geomagnetic K-index of 6 expected",
        "Valid From: 2026 Dec 29 0300 UTC",
        "Valid To: 2026 Dec 29 2100 UTC",
      ]),
      createMessage("2026-12-28 01:00:00.000", [
        "WARNING: Geomagnetic K-index of 7 or greater expected",
        "Valid From: 2026 Dec 28 0100 UTC",
        "Valid To: 2026 Dec 28 0900 UTC",
      ]),
      // 已經達到的通知、其他種類的訊息都不是預警
      createMessage("2026-12-29 06:01:19.380", [
        "ALERT: Geomagnetic K-index of 4 ",
        "Threshold Reached: 2026 Dec 29 0559 UTC",
      ]),
      createMessage("2026-12-29 06:00:00.000", [
        "WARNING: Proton 10MeV Integral Flux above 10pfu expected",
        "Valid From: 2026 Dec 29 0600 UTC",
        "Valid To: 2026 Dec 29 2100 UTC",
      ]),
    ]);

    expect(getActiveWarnings(warnings, NOW)).toEqual([
      {
        kp: 5,
        stormScale: "G1",
        from: new Date("2026-12-29T06:50:00Z"),
        until: new Date("2026-12-29T15:00:00Z"),
      },
      {
        kp: 4,
        stormScale: null,
        from: new Date("2026-12-28T13:32:00Z"),
        until: new Date("2026-12-29T21:00:00Z"),
      },
    ]);
    // 過了有效時間就沒有
    expect(getActiveWarnings(warnings, new Date("2026-12-30T00:00:00Z"))).toEqual([]);
  });

  test("warnings_with_unknown_times_are_rejected", () => {
    expect(() =>
      parseWarnings([
        createMessage("2026-12-29 06:50:58.437", [
          "WARNING: Geomagnetic K-index of 5 expected",
          "Valid From: tomorrow",
        ]),
      ]),
    ).toThrow();
    expect(() => parseWarnings({ error: "maintenance" })).toThrow();
    expect(parseWarnings([])).toEqual([]);
  });
});
