import { describe, expect, test } from "vite-plus/test";

import { getPlanetPositions } from "@/lib/astronomy/solar-system";
import resources from "@/locales/all.server";

import { getMapPlanets, getMarkerRadius } from "./map-scale";
import {
  getLabelBox,
  LABEL_FONT_SIZES,
  overlaps,
  type PlanetLabel,
  placePlanetLabels,
} from "./planet-labels";

const DAY = 86_400_000;
const START = Date.parse("1900-01-01T12:00:00Z");
const END = Date.parse("2100-12-31T12:00:00Z");
// 與各行星公轉週期都不成整數比
const STEP_DAYS = 151;
// 20 秒內水星大約經過其他名稱 8 次，每次只能讓開一次
const MAX_CHANGES = 9;

describe("行星名稱的位置", () => {
  for (const locale of ["zh-TW", "en"] as const) {
    test(`planet_labels_never_overlap ${locale}`, () => {
      const { names } = resources[locale]["solar-system"];
      const failures: string[] = [];

      for (let time = START; time <= END; time += STEP_DAYS * DAY) {
        const date = new Date(time);
        const positions = getPlanetPositions(date);
        for (const trueness of [0, 1]) {
          const planets = getMapPlanets(positions, trueness);
          for (const fontSize of Object.values(LABEL_FONT_SIZES)) {
            const sunRadius = getMarkerRadius("sun", trueness);
            const labels = placePlanetLabels(planets, names, sunRadius, fontSize);
            const boxes = labels.map((label) => getLabelBox(label, fontSize));
            expect(labels).toHaveLength(8);

            const hasOverlap = boxes.some((box, i) =>
              boxes.slice(i + 1).some((other) => overlaps(box, other)),
            );
            const isOutside = boxes.some(
              ({ left, right, top, bottom }) =>
                Math.min(left, top) < -100 || Math.max(right, bottom) > 100,
            );
            if (hasOverlap || isOutside) {
              failures.push(`${date.toISOString().slice(0, 10)} ${trueness} ${fontSize}`);
            }
          }
        }
      }
      expect(failures).toEqual([]);
    });
  }

  test("planet_labels_stay_put_while_playing", () => {
    const { names } = resources.en["solar-system"];
    const fontSize = LABEL_FONT_SIZES.narrow;
    const failures: string[] = [];

    for (const start of ["1931-06-01", "2026-12-28"]) {
      for (const trueness of [0, 1]) {
        const changes = new Map<string, number>();
        let previous: PlanetLabel[] = [];
        // 播放 20 秒：每秒 10 天、30 個影格
        for (let frame = 0; frame <= 600; frame++) {
          const time = Date.parse(start) + (frame / 3) * DAY;
          const planets = getMapPlanets(getPlanetPositions(new Date(time)), trueness);
          const sunRadius = getMarkerRadius("sun", trueness);
          const labels = placePlanetLabels(planets, names, sunRadius, fontSize, previous);
          for (const { id, x, y } of labels) {
            const last = previous.find((label) => label.id === id);
            // 行星一個影格移動不到 1 個單位，超過 5 就是換了位置
            if (last && Math.hypot(last.x - x, last.y - y) > 5) {
              changes.set(id, (changes.get(id) ?? 0) + 1);
            }
          }
          previous = labels;
        }
        for (const [id, count] of changes) {
          if (count > MAX_CHANGES) failures.push(`${start} ${trueness} ${id} ${count}`);
        }
      }
    }
    expect(failures).toEqual([]);
  }, 20_000);
});
