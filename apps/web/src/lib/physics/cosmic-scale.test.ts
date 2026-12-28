import { createInstance } from "i18next";
import { expect, test } from "vite-plus/test";

import resources from "@/locales/all.server";

import {
  EARTH_MODELS,
  FRAME_WIDTH,
  getNearestIndex,
  getPlacements,
  getStation,
  MAX_ZOOM,
  MIN_ZOOM,
  SCALE_OBJECTS,
  type ScaleObjectId,
  shrinkNeighbors,
} from "./cosmic-scale";
import {
  formatInlineName,
  formatLength,
  formatLightTime,
  formatRatio,
} from "./cosmic-scale-format";

const i18n = createInstance();
await i18n.init({ lng: "zh-TW", resources, interpolation: { escapeValue: false } });
const zh = i18n.getFixedT("zh-TW", "scale");
const en = i18n.getFixedT("en", "scale");

function getMeters(id: ScaleObjectId): number {
  return SCALE_OBJECTS.find((object) => object.id === id)!.meters;
}

test("scale_data_is_ordered_and_sourced", () => {
  expect(SCALE_OBJECTS.length).toBeGreaterThanOrEqual(22);
  expect(SCALE_OBJECTS.length).toBeLessThanOrEqual(26);
  expect(new Set(SCALE_OBJECTS.map(({ id }) => id)).size).toBe(SCALE_OBJECTS.length);
  expect(SCALE_OBJECTS[0].meters).toBe(1.7);
  expect(SCALE_OBJECTS.at(-1)!.id).toBe("observable-universe");

  for (const [index, { id, meters, source }] of SCALE_OBJECTS.entries()) {
    expect(source, id).toMatch(/^https:\/\//);
    for (const locale of ["zh-TW", "en"] as const) {
      const { name, measure, comparison } = resources[locale].scale.objects[id];
      for (const text of [name, measure, comparison]) {
        expect(text, `${locale} ${id}`).toMatch(/\S/);
      }
    }
    if (index > 0) {
      const ratio = meters / SCALE_OBJECTS[index - 1].meters;
      expect(ratio, id).toBeGreaterThan(1);
      expect(ratio, id).toBeLessThanOrEqual(100);
    }
  }
  expect(getMeters("sun") / getMeters("earth")).toBeCloseTo(109, 0);

  expect(formatLength(zh, getMeters("jupiter"), "zh-TW")).toBe("142,984 公里");
  expect(formatLength(zh, getMeters("sun"), "zh-TW")).toBe("139 萬公里");
  expect(formatLength(en, getMeters("sun"), "en")).toBe("1.39 million km");
  expect(formatLength(zh, getMeters("oort-cloud"), "zh-TW")).toBe("3.2 光年");
  expect(formatLength(zh, getMeters("observable-universe"), "zh-TW")).toBe("930 億光年");
  expect(formatLightTime(zh, getMeters("sun"), "zh-TW")).toBe("4.6 秒");
  expect(formatLightTime(zh, getMeters("neptune-orbit"), "zh-TW")).toBe("8.3 小時");
  expect(formatLightTime(en, getMeters("milky-way"), "en")).toBe("100,000 years");
  expect(formatRatio(8, "zh-TW")).toBe("11");
  expect(formatInlineName("台北 101", "zh-TW")).toBe("台北 101 ");
  expect(formatInlineName("Holmberg 15A 黑洞", "zh-TW")).toBe(" Holmberg 15A 黑洞");
  expect(formatInlineName("Taipei 101", "en")).toBe("Taipei 101");
});

test("visible_objects_keep_true_ratio", () => {
  for (let zoom = MIN_ZOOM; zoom <= MAX_ZOOM; zoom += 0.05) {
    const placements = getPlacements(zoom);
    expect(placements.length, `${zoom}`).toBeGreaterThan(0);
    const metersPerUnit = 10 ** zoom / FRAME_WIDTH;
    for (const [index, { id, x, size }] of placements.entries()) {
      // 圖上的長度換算回來就是實際大小，因此任兩個的比例也相同
      expect((size * metersPerUnit) / getMeters(id)).toBeCloseTo(1, 9);
      // 由小到大、由左到右，互不重疊
      if (index > 0) {
        const previous = placements[index - 1];
        expect(x).toBeGreaterThan(previous.x + previous.width);
      }
    }
  }

  // 停在每一站時，那個物體完整在畫面內；最近的一站就是它自己
  for (const [index, { id }] of SCALE_OBJECTS.entries()) {
    const station = getStation(index);
    const placement = getPlacements(station).find((item) => item.id === id)!;
    expect(placement.x, id).toBeGreaterThanOrEqual(0);
    expect(placement.x + placement.width, id).toBeLessThanOrEqual(FRAME_WIDTH);
    expect(getNearestIndex(station), id).toBe(index);
    // 右側看得到下一個物體的邊緣
    if (index < SCALE_OBJECTS.length - 1) {
      const next = getPlacements(station).find((item) => item.index === index + 1);
      expect(next?.x, id).toBeLessThan(FRAME_WIDTH * 0.95);
    }
  }
  expect(getStation(0)).toBe(MIN_ZOOM);
  expect(getStation(SCALE_OBJECTS.length - 1)).toBe(MAX_ZOOM);
  expect(getNearestIndex(MIN_ZOOM - 5)).toBe(0);
  expect(getNearestIndex(MAX_ZOOM + 5)).toBe(SCALE_OBJECTS.length - 1);
});

test("shrunk_earth_scales_neighbors", () => {
  const getTexts = (model: keyof typeof EARTH_MODELS) =>
    Object.fromEntries(
      shrinkNeighbors(EARTH_MODELS[model].meters).map(({ id, size, distance }) => [
        id,
        [formatLength(zh, size, "zh-TW", 2), formatLength(zh, distance, "zh-TW", 3)],
      ]),
    );

  const marble = getTexts("marble");
  expect(marble.moon).toEqual(["4.4 公釐", "48.2 公分"]);
  expect(marble.sun).toEqual(["1.7 公尺", "188 公尺"]);
  expect(marble.jupiter).toEqual(["18 公分", "976 公尺"]);
  expect(marble.neptune).toEqual(["6.2 公分", "5.64 公里"]);
  // 最近的恆星遠到超過地球一圈
  expect(marble.proxima[1]).toMatch(/^5\.\d+ 萬公里$|^50,\d{3} 公里$/);

  const basketball = getTexts("basketball");
  expect(basketball.moon).toEqual(["6.5 公分", "7.19 公尺"]);
  expect(basketball.sun[0]).toBe("26 公尺");
  expect(Object.keys(EARTH_MODELS)).toEqual(["marble", "baseball", "basketball"]);
});
