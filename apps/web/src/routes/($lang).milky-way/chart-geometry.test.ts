import { expect, test } from "vite-plus/test";

import { getMilkyWayNights } from "@/lib/astronomy/milky-way";
import { addDays } from "@/lib/calendar-date";
import { CITIES } from "@/lib/cities";

import { getChartLabels } from "./chart-geometry";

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
