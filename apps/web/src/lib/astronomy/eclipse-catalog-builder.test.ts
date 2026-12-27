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

    expect(singapore).toMatchObject({ kind: "partial", beginVisible: true, endVisible: false });
    expect(singapore?.obscuration).toBeGreaterThan(0.005);
    expect(singapore?.obscuration).toBeLessThan(0.4);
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
