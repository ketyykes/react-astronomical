import { describe, expect, test } from "vite-plus/test";

import { getPlanetPositions } from "@/lib/astronomy/solar-system";
import resources from "@/locales";

import { getMapPlanets, getMarkerRadius } from "./map-scale";
import { getLabelBox, LABEL_FONT_SIZES, overlaps, placePlanetLabels } from "./planet-labels";

const DAY = 86_400_000;
const START = Date.parse("1900-01-01T12:00:00Z");
const END = Date.parse("2100-12-31T12:00:00Z");
// 與各行星公轉週期都不成整數比
const STEP_DAYS = 151;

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
});
