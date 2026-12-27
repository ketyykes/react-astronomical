import { describe, expect, test } from "vite-plus/test";

import { findEclipse } from "@/lib/astronomy/eclipses.server";
import { resolveCity } from "@/lib/cities";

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

    expect(view).toMatchObject({ visibility: "total", fullSeconds: 233 });
    expect(phases.map(({ id }) => id)).toEqual([
      "partialBegin",
      "totalBegin",
      "peak",
      "totalEnd",
      "partialEnd",
    ]);
  });

  test("phases_show_global_peak_when_not_visible", () => {
    const { view, phases } = getDetails("total-solar-eclipse-2027-08-02", "taipei");

    expect(view).toBeNull();
    expect(phases).toEqual([
      { id: "peak", time: new Date("2027-08-02T10:06:35Z"), altitude: null, isBest: false },
    ]);
  });

  test("elsewhere_picks_one_city_per_time_zone", () => {
    expect(getDetails("total-solar-eclipse-2027-08-02", "taipei").elsewhere).toEqual({
      count: 2,
      ids: ["london", "singapore"],
    });
    // 台灣的 7 個城市同時區，只列一個
    const { elsewhere } = getDetails("total-lunar-eclipse-2028-12-31", "new-york");
    expect(elsewhere.count).toBe(12);
    expect(elsewhere.ids).toHaveLength(5);
    expect(elsewhere.ids).toContain("taipei");
    expect(elsewhere.ids).not.toContain("tainan");
  });
});
