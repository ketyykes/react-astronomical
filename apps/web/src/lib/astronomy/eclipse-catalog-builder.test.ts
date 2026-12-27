import { describe, expect, test } from "vite-plus/test";

import { buildEclipses, type Eclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import eclipseData from "@/lib/astronomy/eclipse-data.json";

const MINUTE = 60_000;
const committedEclipses = eclipseData as Eclipse[];
const eclipsesOf2027 = buildEclipses(2027, 2027);

function findEclipse(eclipses: Eclipse[], type: "solar" | "lunar", date: string) {
  return eclipses.find((eclipse) => eclipse.type === type && eclipse.peak.startsWith(date));
}

function minutesBetween(a: string | undefined, b: string) {
  return Math.abs(Date.parse(a ?? "") - Date.parse(b)) / MINUTE;
}

describe("日月食資料", () => {
  test("catalog_matches_known_total_solar_eclipse", () => {
    const eclipse = findEclipse(eclipsesOf2027, "solar", "2027-08-02");

    expect(eclipse).toMatchObject({ kind: "total", slug: "total-solar-eclipse-2027-08-02" });
    expect(minutesBetween(eclipse?.peak, "2027-08-02T10:07:00Z")).toBeLessThanOrEqual(2);

    const duration = eclipse?.type === "solar" ? eclipse.greatest?.durationSeconds : undefined;
    expect(duration).toBeGreaterThanOrEqual(370);
    expect(duration).toBeLessThanOrEqual(395);
  });

  test("catalog_matches_known_total_lunar_eclipse", () => {
    const eclipse = findEclipse(committedEclipses, "lunar", "2028-12-31");

    expect(eclipse).toMatchObject({ kind: "total", slug: "total-lunar-eclipse-2028-12-31" });
    expect(minutesBetween(eclipse?.peak, "2028-12-31T16:52:00Z")).toBeLessThanOrEqual(2);
  });

  test("solar_visibility_ignores_phases_below_horizon", () => {
    const eclipse = findEclipse(eclipsesOf2027, "solar", "2027-08-02");
    const singapore = eclipse?.type === "solar" ? eclipse.cities.singapore : undefined;

    // 新加坡在食甚前日落，遮蔽最大的時刻就是日落當下
    expect(singapore?.kind).toBe("partial");
    expect(singapore?.obscuration).toBeCloseTo(0.232, 3);
    expect(singapore?.visibleBegin).toBe(singapore?.begin);
    expect(singapore?.visibleEnd).toBe(singapore?.peak);
    expect(Date.parse(singapore?.visibleEnd ?? "")).toBeLessThan(Date.parse(singapore?.end ?? ""));
  });

  // 台北日出時遮蔽約 0.71%，1 分鐘內就降到 0.5% 以下，只看固定間隔的取樣點會漏列
  test("solar_visibility_includes_maximum_at_sunrise", () => {
    const eclipse = findEclipse(committedEclipses, "solar", "2046-02-05");
    const taipei = eclipse?.type === "solar" ? eclipse.cities.taipei : undefined;

    expect(taipei).toMatchObject({ kind: "partial", peakAltitude: 0 });
    expect(taipei?.obscuration).toBeCloseTo(0.0071, 4);
    expect(taipei?.visibleBegin).toBe(taipei?.peak);
    expect(taipei?.visibleEnd).toBe(taipei?.end);
  });

  test("lunar_visibility_reports_moonset_time", () => {
    const eclipse = findEclipse(committedEclipses, "lunar", "2026-03-03");
    const lunar = eclipse?.type === "lunar" ? eclipse : undefined;
    const newYork = lunar?.cities["new-york"];
    const tokyo = lunar?.cities.tokyo;

    // 紐約當天月落約為 06:27 EST
    expect(newYork?.visibility).toBe("part");
    expect(newYork?.visibleBegin).toBe(lunar?.contacts.partialBegin);
    expect(minutesBetween(newYork?.visibleEnd, "2026-03-03T11:27:00Z")).toBeLessThanOrEqual(3);
    expect(tokyo).toMatchObject({
      visibility: "all",
      visibleBegin: lunar?.contacts.partialBegin,
      visibleEnd: lunar?.contacts.partialEnd,
    });
  });

  // astronomy-engine 沒有全環食類型，中心線未觸及地面的全食與環食也只回報為偏食；以 NASA 目錄核對
  test("catalog_classifies_hybrid_and_non_central_solar_eclipses", () => {
    const hybrids = committedEclipses.filter((eclipse) => eclipse.kind === "hybrid");

    expect(hybrids.map((eclipse) => eclipse.peak.slice(0, 10))).toEqual([
      "2031-11-14",
      "2049-11-25",
      "2050-05-20",
    ]);
    expect(findEclipse(committedEclipses, "solar", "2043-04-09")?.kind).toBe("total");
    expect(findEclipse(committedEclipses, "solar", "2043-10-03")?.kind).toBe("annular");
  });

  // NASA 目錄的本影食分為 -0.003；astronomy-engine 判為遮蔽僅 0.01% 的偏食
  test("grazing_umbral_contact_is_classified_as_penumbral", () => {
    const eclipse = findEclipse(committedEclipses, "lunar", "2042-09-29");

    expect(eclipse).toMatchObject({ kind: "penumbral", obscuration: 0 });
    expect(eclipse).not.toHaveProperty("contacts.partialBegin");
  });

  test("committed_data_matches_builder", () => {
    expect(committedEclipses.filter((eclipse) => eclipse.peak.startsWith("2027"))).toEqual(
      eclipsesOf2027,
    );
  });
});
