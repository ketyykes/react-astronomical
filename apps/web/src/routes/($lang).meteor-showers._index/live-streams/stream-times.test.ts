import { expect, test } from "vite-plus/test";

import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";
import { getNextPeak } from "@/lib/astronomy/meteor-showers.server";

import {
  getActivity,
  getNearest,
  getOpening,
  getPlayRate,
  getRange,
  getStatus,
  getStreamPeaks,
} from "./stream-times";

const DAY = 86_400_000;
const getPeaks = (now: string) =>
  getStreamPeaks(
    METEOR_SHOWERS.map((shower) => ({
      id: shower.id,
      peak: getNextPeak(shower, new Date(now)),
    })),
  );

test("seven_showers_are_listed_in_order_from_any_date", () => {
  expect(getPeaks("2027-01-02").map(({ id }) => id)).toEqual([
    "lyrids",
    "eta-aquariids",
    "perseids",
    "draconids",
    "orionids",
    "leonids",
    "geminids",
  ]);
  const autumn = getPeaks("2027-09-01");
  expect(autumn[0].id).toBe("draconids");
  expect(autumn[6].id).toBe("perseids");
  const { start, end } = getRange(autumn);
  expect((end - start) / DAY).toBeLessThan(400);
});

test("status_names_the_stream_earth_is_in_or_the_next_one", () => {
  const peaks = getPeaks("2027-01-02");
  const perseids = peaks[2].time;
  expect(getStatus(peaks, perseids + 2 * DAY)).toMatchObject({
    isInside: true,
    peak: { id: "perseids", stream: "swift-tuttle" },
  });
  expect(getStatus(peaks, perseids - 30 * DAY)).toMatchObject({
    isInside: false,
    days: 30,
    peak: { id: "perseids" },
  });
  expect(getStatus(peaks, peaks[6].time + 10 * DAY).days).toBeNull();
  // 天龍座與獵戶座只差約 12 天
  expect(getNearest(peaks, peaks[3].time + 2 * DAY).id).toBe("draconids");
});

test("dust_lights_up_and_playback_slows_down_at_the_peak", () => {
  const peaks = getPeaks("2027-01-02");
  const perseids = peaks[2].time;
  expect(getActivity(peaks, perseids)).toBe(1);
  expect(getActivity(peaks, perseids - 30 * DAY)).toBeLessThan(0.01);
  // 寫「正穿過」的四天都慢慢播，才讀得完
  for (const day of [-2, 0, 2]) {
    expect(getPlayRate(peaks, perseids + day * DAY) / DAY).toBeCloseTo(1, 5);
  }
  expect(getPlayRate(peaks, perseids - 30 * DAY) / DAY).toBeCloseTo(14, 5);
});

test("halley_lights_up_for_both_of_its_showers", () => {
  const peaks = getPeaks("2027-01-02");
  for (const id of ["eta-aquariids", "orionids"]) {
    const { time } = peaks.find((peak) => peak.id === id)!;
    expect(getNearest(peaks, time).stream, id).toBe("halley");
    expect(getActivity(peaks, time), id).toBe(1);
  }
});

test("opening_passes_several_showers_on_any_date", () => {
  for (let month = 0; month < 24; month++) {
    const peaks = getPeaks(new Date(Date.UTC(2027, month / 2, (month % 2) * 15 + 1)).toISOString());
    const { start, end } = getOpening(peaks);
    const passed = peaks.filter(({ time }) => time >= start && time <= end);
    expect(passed.length, peaks[0].id).toBeGreaterThanOrEqual(2);
    expect(end).toBeLessThanOrEqual(getRange(peaks).end);
  }
});
