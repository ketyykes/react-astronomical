import { expect, test } from "vite-plus/test";

import type { Locale } from "@/i18n/config";
import { addDays } from "@/lib/calendar-date";
import { getSighting, SPOTS } from "@/lib/sun-spots/sightings.server";
import { getSkylineFigure } from "@/lib/sun-spots/skyline.server";
import { formatSpotTime } from "@/lib/sun-spots/spot-format";
import resources from "@/locales/all.server";

import {
  type Box,
  getHiddenPoints,
  getNameBox,
  getTimeBoxes,
  placeLandmarkNames,
} from "./landmark-names";

/** 某個地點某一天圖上的文字 */
function getFigure(spot: (typeof SPOTS)[number], date: string, locale: Locale) {
  const sighting = getSighting(spot, date);
  const figure = getSkylineFigure(spot, sighting);
  const texts = resources[locale]["sun-spots"];
  const labels = {
    kind: spot.kind,
    times: figure.suns.map(({ time }) => formatSpotTime(time, locale)),
    flat: texts.spot.skyline.flat.replace("{{time}}", formatSpotTime(sighting.flatTime, locale)),
  };
  const landmarks = figure.landmarks.map((item) => ({ ...item, name: texts.landmarks[item.id] }));
  const names = placeLandmarkNames(figure, labels, landmarks, sighting.landmark);
  return { figure, labels, names, sighting };
}

const isOverlapping = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

test("names_never_cover_times_paths_or_each_other", () => {
  let nearSun = 0;
  let named = 0;
  for (const spot of SPOTS) {
    for (let day = 0; day < 365; day += 5) {
      const date = addDays("2027-01-01", day);
      for (const locale of ["zh-TW", "en"] as const) {
        const { figure, labels, names, sighting } = getFigure(spot, date, locale);
        if (sighting.landmark) {
          nearSun++;
          if (names.some(({ id }) => id === sighting.landmark)) named++;
        }
        for (let width = 288; width <= 640; width += 16) {
          const message = `${spot.id} ${date} ${locale} ${width}px`;
          const boxes = names.map((name) => getNameBox(name, figure, width));
          const times = getTimeBoxes(figure, labels, width);
          for (const [index, box] of boxes.entries()) {
            expect(box.left, message).toBeGreaterThanOrEqual(0);
            expect(box.right, message).toBeLessThanOrEqual(width);
            for (const other of [...times, ...boxes.slice(index + 1)]) {
              expect(isOverlapping(box, other), message).toBe(false);
            }
            // 太陽被擋住時走過的虛線也不穿過山名
            const scale = width / figure.width;
            for (const { x, y } of getHiddenPoints(figure)) {
              const isInside =
                x * scale > box.left &&
                x * scale < box.right &&
                y * scale > box.top &&
                y * scale < box.bottom;
              expect(isInside, message).toBe(false);
            }
          }
        }
      }
    }
  }
  // 太陽旁邊的山，多數日子都標得出來；放不下的日子，答案的文字仍會寫出是哪座山
  expect(named / nearSun).toBeGreaterThan(0.8);
});

test("names_move_away_from_the_time_beside_the_sun", () => {
  const { names, figure } = getFigure(
    SPOTS.find(({ id }) => id === "hehuanshan")!,
    "2027-01-01",
    "zh-TW",
  );
  // 奇萊北峰在太陽旁邊，比它出現的地方高；山名往下移，避開右邊的時刻
  const qilai = names.find(({ id }) => id === "qilai-north")!;
  expect(qilai.y).toBeLessThan(figure.suns[0].y);
  expect(qilai.nameY).toBeGreaterThan(qilai.y + 5);
});
