import { expect, test } from "vite-plus/test";

import type { IssPass, IssPassPoint } from "@/lib/astronomy/iss-passes.server";

import { findPassIndex, getPassParam } from "./selected-pass";

function createPass(peakTime: string): IssPass {
  const peak: IssPassPoint = { time: new Date(peakTime), altitude: 40, azimuth: 180 };
  return { start: peak, startReason: "horizon", peak, end: peak, endReason: "horizon" };
}

const PASSES = [
  createPass("2026-12-28T10:12:40Z"),
  createPass("2026-12-29T09:25:59Z"),
  // 同一次飛越中途短暫進入影子，分成相隔幾分鐘的兩段
  createPass("2026-12-29T09:29:10Z"),
];

test("pass_param_finds_the_same_pass", () => {
  expect(getPassParam(PASSES[1])).toBe("2026-12-29T09:25Z");
  for (const [index, pass] of PASSES.entries()) {
    expect(findPassIndex(PASSES, getPassParam(pass))).toBe(index);
  }
});

test("pass_param_tolerates_five_minutes", () => {
  expect(findPassIndex(PASSES, "2026-12-29T09:21Z")).toBe(1);
  expect(findPassIndex(PASSES, "2026-12-29T09:34Z")).toBe(2);
  expect(findPassIndex(PASSES, "2026-12-29T09:20Z")).toBe(0);
  expect(findPassIndex(PASSES, "2026-12-29T09:35Z")).toBe(0);
  // 兩段都在容許範圍內時取較近的
  expect(findPassIndex(PASSES, "2026-12-29T09:27Z")).toBe(1);
  expect(findPassIndex(PASSES, "2026-12-29T09:28Z")).toBe(2);
});

test("unknown_pass_param_falls_back_to_next_pass", () => {
  // 沒有參數、無效值、已經過去的過境
  for (const param of [null, "", "abc", "2026-13-45T99:99Z", "2026-12-20T10:00Z"]) {
    expect(findPassIndex(PASSES, param), String(param)).toBe(0);
  }
});
