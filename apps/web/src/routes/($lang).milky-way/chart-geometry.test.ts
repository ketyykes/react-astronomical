import { expect, test } from "vite-plus/test";

import { getMilkyWayNights } from "@/lib/astronomy/milky-way";
import { addDays } from "@/lib/calendar-date";
import { CITIES } from "@/lib/cities";

import {
  CHART_MINUTES,
  getChartLabels,
  getColumns,
  getCoreLine,
  getMinute,
} from "./chart-geometry";

test("chart_labels_keep_apart_in_every_season", () => {
  for (const city of CITIES) {
    for (let day = 0; day < 365; day += 15) {
      const nights = getMilkyWayNights(addDays("2027-01-01", day), 366, city);
      const labels = getChartLabels(nights).filter(({ key }) => key !== "day");
      const label = `${city.id} ${nights[0].date} ${JSON.stringify(labels)}`;
      // 每個城市任何時候開啟都有標示；倫敦只有全黑的部分
      expect(
        labels.map(({ key }) => key),
        label,
      ).toEqual(expect.arrayContaining(city.id === "london" ? ["dark"] : ["visible", "moonlit"]));
      for (const [order, { key, index }] of labels.entries()) {
        // 文字約 96 像素寬，最窄的橫向圖每晚約 1.5 像素
        expect(index, label).toBeGreaterThanOrEqual(35);
        expect(index, label).toBeLessThanOrEqual(330);
        for (const other of labels.slice(order + 1)) {
          expect(Math.abs(other.index - index), label).toBeGreaterThanOrEqual(55);
        }
        // 標在整晚都符合的那一條上，不在邊緣
        if (key === "visible") {
          for (const near of [-3, 0, 3]) expect(nights[index + near].reason, label).toBeNull();
        }
        if (key === "moonlit") {
          for (const near of [-2, 0, 2]) expect(nights[index + near].reason, label).toBe("moon");
        }
      }
    }
  }
});

/** 依瀏覽器的規則讀出路徑的每一條線，點是 [第幾晚, 分鐘] */
function readLines(path: string): number[][][] {
  const lines: number[][][] = [];
  let [x, y] = [0, 0];
  for (const [, command, dx, dy] of path.matchAll(/([ml])(-?\d+) (-?\d+)/g)) {
    x += Number(dx);
    y += Number(dy);
    if (command === "m") lines.push([]);
    lines.at(-1)!.push([x, y]);
  }
  return lines;
}

test("chart_paths_keep_every_night_in_place", () => {
  for (const city of CITIES) {
    const nights = getMilkyWayNights("2027-01-01", 366, city);
    const clamp = (minute: number) => Math.round(Math.min(Math.max(minute, 0), CHART_MINUTES));
    const expected = nights.flatMap((night, index) =>
      night.darkCore
        .map(({ start, end }) => [start, end].map((time) => [index, clamp(getMinute(time, night))]))
        .filter(([[, start], [, end]]) => start < end),
    );
    const columns = readLines(getColumns(nights, ({ darkCore }) => darkCore));
    expect(
      columns.map((line) => [...line].sort((a, b) => a[1] - b[1])),
      city.id,
    ).toEqual(expected);

    for (const edge of ["start", "end"] as const) {
      // 圖上看得到的每一次升落都有一點；正午剛好在天上時，時段的起訖不是升落
      const rises = nights.flatMap((night, index) =>
        night.coreUp
          .filter((interval) => interval[edge] !== (edge === "start" ? night.noon : night.nextNoon))
          .map((interval) => Math.round(getMinute(interval[edge], night)))
          .filter((minute) => minute >= 0 && minute <= CHART_MINUTES)
          .slice(0, 1)
          .map((minute) => [index, minute]),
      );
      expect(readLines(getCoreLine(nights, edge)).flat(), city.id).toEqual(rises);
    }
  }
});
