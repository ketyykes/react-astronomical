import { describe, expect, test } from "vite-plus/test";

import { resolveCity } from "@/lib/cities";

import { getNextEclipses, getNextTotalEclipse, getUpcomingYears } from "./city-eclipses.server";

const from = new Date("2026-12-28T00:00:00Z");

describe("全球下一次日全食", () => {
  test("next_total_eclipse_names_longest_place", () => {
    expect(getNextTotalEclipse(from, "zh-TW")).toMatchObject({
      slug: "total-solar-eclipse-2027-08-02",
      place: "埃及路克索附近",
      durationSeconds: 383,
    });
    expect(getNextTotalEclipse(from, "en")?.place).toBe("near Luxor, Egypt");
  });

  test("next_total_eclipse_skips_past_and_other_kinds", () => {
    const getSlug = (now: string) => getNextTotalEclipse(new Date(now), "zh-TW")?.slug;
    // 2028-01-26 是日環食
    expect(getSlug("2027-08-03T00:00:00Z")).toBe("total-solar-eclipse-2028-07-22");
    expect(getSlug("2050-12-31T00:00:00Z")).toBeUndefined();
  });
});

describe("下一次看得到的日食與月食", () => {
  test("next_solar_eclipse_distinguishes_local_and_global_kind", () => {
    expect(getNextEclipses(from, resolveCity("london")).solar).toMatchObject({
      slug: "total-solar-eclipse-2027-08-02",
      kind: "partial",
      globalKind: "total",
      detail: "partial",
    });
  });

  test("next_solar_eclipse_reports_local_totality", () => {
    expect(getNextEclipses(from, resolveCity("sydney")).solar).toMatchObject({
      slug: "total-solar-eclipse-2028-07-22",
      kind: "total",
      detail: "total",
      fullSeconds: 229,
    });
  });

  test("next_solar_eclipse_reports_sunset_before_maximum", () => {
    // 倫敦 2028-01-26 日落時仍未到食甚
    const { solar } = getNextEclipses(new Date("2028-01-01T00:00:00Z"), resolveCity("london"));

    expect(solar).toMatchObject({ slug: "annular-solar-eclipse-2028-01-26", detail: "atSunset" });
  });

  test("next_lunar_eclipse_describes_visible_part", () => {
    const getDetail = (now: string, city: string) =>
      getNextEclipses(new Date(now), resolveCity(city)).lunar;

    expect(getDetail("2026-12-28T00:00:00Z", "taipei")?.detail).toBe("partial");
    expect(getDetail("2028-12-01T00:00:00Z", "taipei")?.detail).toBe("total");
    // 台北 2029-12-21 清晨月亮在全食途中落下
    expect(getDetail("2029-12-01T00:00:00Z", "taipei")?.detail).toBe("totalCut");
  });

  test("next_lunar_eclipse_reports_visible_obscuration", () => {
    const getLunar = (now: string, city: string) =>
      getNextEclipses(new Date(now), resolveCity(city)).lunar;

    const london = getLunar("2039-06-01T00:00:00Z", "london");
    expect(london?.detail).toBe("partialCut");
    expect(london?.obscuration).toBeCloseTo(0.107, 2);

    const taipei = getLunar("2050-05-01T00:00:00Z", "taipei");
    expect(taipei?.detail).toBe("totalMissed");
    expect(taipei?.obscuration).toBeCloseTo(0.3, 1);
  });

  test("next_eclipses_are_null_after_catalog_ends", () => {
    expect(getNextEclipses(new Date("2051-01-01T00:00:00Z"), resolveCity("taipei"))).toEqual({
      solar: null,
      lunar: null,
      bloodMoon: null,
    });
  });
});

describe("未來的日食與月食", () => {
  test("upcoming_years_group_by_local_date", () => {
    // 食甚為 2028-12-31T16:51:55Z，台北已是 2029 年
    const slug = "total-lunar-eclipse-2028-12-31";
    const findYear = (cityId: string) =>
      getUpcomingYears(from, resolveCity(cityId), false).years.find(({ eclipses }) =>
        eclipses.some((eclipse) => eclipse.slug === slug),
      )?.year;

    expect(findYear("taipei")).toBe("2029");
    expect(findYear("london")).toBe("2028");
  });

  test("upcoming_years_visible_only_starts_with_next_answers", () => {
    const city = resolveCity("taipei");
    const eclipses = getUpcomingYears(from, city, true).years.flatMap((group) => group.eclipses);
    const { solar, lunar } = getNextEclipses(from, city);

    // 半影月食肉眼難以察覺，不算看得到
    expect(eclipses.find(({ type }) => type === "lunar")?.slug).toBe(lunar?.slug);
    expect(eclipses.find(({ type }) => type === "solar")?.slug).toBe(solar?.slug);
  });

  test("upcoming_years_keep_eclipse_in_progress", () => {
    // 台北 2030-06-01 日食 08:15:04Z 食甚、09:14:50Z 結束
    const getFirst = (now: string) =>
      getUpcomingYears(new Date(now), resolveCity("taipei"), false).years[0].eclipses[0].slug;

    expect(getFirst("2030-06-01T09:00:00Z")).toBe("annular-solar-eclipse-2030-06-01");
    expect(getFirst("2030-06-01T09:30:00Z")).toBe("partial-lunar-eclipse-2030-06-15");
  });
});

test("hidden_eclipse_keeps_its_date_near_midnight", () => {
  const { years } = getUpcomingYears(from, resolveCity("taipei"), false);
  const eclipse = years
    .flatMap(({ eclipses }) => eclipses)
    .find(({ slug }) => slug === "annular-solar-eclipse-2027-02-06");
  expect(eclipse?.time.getTime()).toBeLessThan(Date.parse("2027-02-07T00:00:00+08:00"));
});
