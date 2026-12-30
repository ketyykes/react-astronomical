import { describe, expect, test } from "vite-plus/test";

import { getEclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";
import { findEclipse, getAllEclipses } from "@/lib/astronomy/eclipses.server";
import { CITIES, resolveCity } from "@/lib/cities";
import { getBestTime } from "@/lib/eclipse-format";

import { getEclipseDetails } from "./eclipse-details.server";

function getDetails(slug: string, cityId: string) {
  const eclipse = findEclipse(slug);
  if (!eclipse) throw new Error(`找不到 ${slug}`);
  return getEclipseDetails(eclipse, resolveCity(cityId));
}

describe("日月食專頁資料", () => {
  test("phases_use_sunset_when_local_maximum_is_below_horizon", () => {
    // 新加坡 2027-08-02 日落時仍未到食甚
    const { view, phases } = getDetails("total-solar-eclipse-2027-08-02", "singapore");

    expect(view).toMatchObject({ risesDuring: false, setsDuring: true });
    expect(phases.map(({ id }) => id)).toEqual(["partialBegin", "set", "partialEnd"]);
    expect(phases[1].isBest).toBe(true);
    expect(phases[2].altitude).toBeLessThan(0);
  });

  test("phases_include_local_totality", () => {
    const { view, phases } = getDetails("total-solar-eclipse-2028-07-22", "sydney");

    expect(view).toMatchObject({ visibility: "total", fullSeconds: 229 });
    expect(phases.map(({ id }) => id)).toEqual([
      "partialBegin",
      "totalBegin",
      "peak",
      "totalEnd",
      "partialEnd",
    ]);
  });

  test("phases_show_global_times_when_not_visible", () => {
    const { view, phases } = getDetails("total-solar-eclipse-2027-08-02", "taipei");

    expect(view).toBeNull();
    // 全球的起訖，和 timeanddate 與中央氣象署（15:30 到 20:43）公布的相同
    expect(phases.map(({ id, time }) => [id, time.toISOString().slice(11, 16)])).toEqual([
      ["partialBegin", "07:30"],
      ["totalBegin", "08:23"],
      ["peak", "10:07"],
      ["totalEnd", "11:50"],
      ["partialEnd", "12:43"],
    ]);
    expect(phases.every(({ altitude, isBest }) => altitude === null && !isBest)).toBe(true);
  });

  test("elsewhere_picks_one_city_per_time_zone", () => {
    expect(getDetails("total-solar-eclipse-2027-08-02", "taipei").elsewhere).toEqual({
      sight: "partial",
      count: 2,
      ids: ["london", "singapore"],
    });
    // 台灣的 7 個城市同時區，只列一個
    // 雪梨看得到日全食，新加坡只有日偏食
    expect(getDetails("total-solar-eclipse-2028-07-22", "taipei").elsewhere.sight).toBe("mixed");

    const { elsewhere } = getDetails("total-lunar-eclipse-2028-12-31", "new-york");
    expect(elsewhere.sight).toBe("same");
    expect(elsewhere.count).toBe(12);
    expect(elsewhere.ids).toHaveLength(5);
    expect(elsewhere.ids).toContain("taipei");
    expect(elsewhere.ids).not.toContain("tainan");
  });

  test("lunar_view_obscuration_uses_visible_moment", () => {
    // 倫敦 2039-06-06 月出時本影食已近尾聲，全球食甚為 0.9283
    const london = getDetails("partial-lunar-eclipse-2039-06-06", "london");
    expect(london.view?.obscuration).toBeCloseTo(0.107, 2);
    expect(london.facts?.obscuration).toBe(0.9283);

    // 台北 2050-05-07 清晨在食既之前月落
    const taipei = getDetails("total-lunar-eclipse-2050-05-06", "taipei").view;
    expect(taipei?.fullSeconds).toBe(0);
    expect(taipei?.obscuration).toBeCloseTo(0.3, 1);

    // 食甚在地平線下，但看得到一部分全食
    expect(getDetails("total-lunar-eclipse-2029-12-20", "taipei").view?.obscuration).toBe(1);
  });

  test("lunar_view_obscuration_matches_simulation", () => {
    for (const eclipse of getAllEclipses()) {
      if (eclipse.type !== "lunar") continue;
      // 各地同一時刻看到的月食比例相同；模擬很耗時，最佳時刻相同的城市共用一次結果
      const coverages = new Map<number, number>();
      for (const city of CITIES) {
        const { view } = getEclipseDetails(eclipse, city);
        if (!view) continue;
        const best = getBestTime(eclipse, city.id).getTime();
        if (!coverages.has(best)) {
          const { frames, peakIndex } = getEclipseSimulation(eclipse, city)!;
          coverages.set(best, frames[peakIndex].coverage);
        }
        const label = `${eclipse.slug} ${city.id}`;

        expect(view.obscuration, label).toBeCloseTo(coverages.get(best)!, 2);
        // 看不到全食時不能寫成 100%
        if (view.fullSeconds === 0) expect(view.obscuration, label).toBeLessThan(1);
      }
    }
  });
});
