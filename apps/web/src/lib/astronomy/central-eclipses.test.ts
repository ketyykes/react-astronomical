import { Observer, SearchLocalSolarEclipse } from "astronomy-engine";
import { expect, test } from "vite-plus/test";

import { CITIES, resolveCity } from "@/lib/cities";
import { getFullSeconds } from "@/lib/eclipse-format";
import { getTotalityCities } from "@/lib/eclipse-map/totality-cities.server";

import { getNextCentralEclipses, TAIWAN_TOTAL_ECLIPSE } from "./central-eclipses.server";
import { findEclipse } from "./eclipses.server";

const NOW = new Date("2026-12-30T00:00:00Z");

function search(date: string, latitude: number, longitude: number) {
  const before = new Date(Date.parse(date) - 2 * 86_400_000);
  return SearchLocalSolarEclipse(before, new Observer(latitude, longitude, 0));
}

test("next_total_eclipse_by_city", () => {
  const getNext = (id: string, now = NOW) => getNextCentralEclipses(now, resolveCity(id));
  expect(getNext("sydney").total).toEqual({
    time: new Date("2028-07-22T04:01:24Z"),
    slug: "total-solar-eclipse-2028-07-22",
  });
  // 當天結束之前仍是這一次，之後改列下一次
  expect(getNext("sydney", new Date("2028-07-22T05:00:00Z")).total).not.toBeNull();
  expect(getNext("sydney", new Date("2028-08-01T00:00:00Z")).total).toBeNull();
  expect(getNext("new-york").total).toMatchObject({ slug: null });
  expect(getNext("london")).toMatchObject({ total: null, annular: null });
  expect(getNext("taipei")).toMatchObject({ total: null, annular: null });
  expect(getNext("tokyo")).toEqual({ total: null, annular: null, taiwanObscuration: null });

  // 和重新計算的相同
  for (const city of CITIES) {
    const { total, annular } = getNext(city.id);
    for (const [kind, next] of Object.entries({ total, annular })) {
      if (!next) continue;
      const found = search(next.time.toISOString(), city.latitude, city.longitude);
      expect(found.kind, city.id).toBe(kind);
      expect(Math.abs(found.peak.time.date.getTime() - next.time.getTime())).toBeLessThan(1000);
    }
  }
});

test("taiwan_total_eclipse_of_2070", () => {
  // NASA 的路徑表：01:53 UTC 中心線在北緯 21.34 度、東經 121.19 度，北緣在北緯 21.93 度、東經 120.65 度
  for (const [latitude, longitude] of [
    [21.9, 120.85],
    [22.05, 121.55],
  ]) {
    const { kind, peak } = search("2070-04-11", latitude, longitude);
    expect(kind).toBe("total");
    expect(Math.abs(peak.time.date.getTime() - TAIWAN_TOTAL_ECLIPSE.time.getTime())).toBeLessThan(
      2 * 60_000,
    );
  }
  const taiwan = CITIES.filter(({ timeZone }) => timeZone === "Asia/Taipei");
  expect(Object.keys(TAIWAN_TOTAL_ECLIPSE.obscurations)).toEqual(taiwan.map(({ id }) => id));
  for (const { id, latitude, longitude } of taiwan) {
    const { kind, obscuration } = search("2070-04-11", latitude, longitude);
    expect(kind, id).toBe("partial");
    expect(TAIWAN_TOTAL_ECLIPSE.obscurations[id], id).toBeCloseTo(obscuration, 2);
  }
});

test("totality_cities_match_nasa", () => {
  const find = (slug: string, id: string) =>
    getTotalityCities(slug).find((city) => city.id === id)!;
  const luxor = find("total-solar-eclipse-2027-08-02", "luxor");
  expect(luxor.time.toISOString()).toMatch(/^2027-08-02T10:0[45]:/);
  // NASA 路徑表的中心線在這附近是 6 分 23 秒，路克索略偏離中心線
  expect(luxor.durationSeconds).toBeGreaterThan(375);
  expect(luxor.durationSeconds).toBeLessThan(384);

  // 雪梨和專頁開頭的長度相同
  const sydney = findEclipse("total-solar-eclipse-2028-07-22")!.cities.sydney!;
  expect(find("total-solar-eclipse-2028-07-22", "sydney").durationSeconds).toBe(
    getFullSeconds(sydney as Parameters<typeof getFullSeconds>[0], sydney),
  );

  for (const [slug, count] of [
    ["total-solar-eclipse-2027-08-02", 10],
    ["total-solar-eclipse-2028-07-22", 7],
    ["total-solar-eclipse-2030-11-25", 4],
  ] as const) {
    const cities = getTotalityCities(slug);
    expect(cities, slug).toHaveLength(count);
    for (const { durationSeconds, altitude } of cities) {
      expect(durationSeconds).toBeGreaterThan(60);
      expect(altitude).toBeGreaterThan(0);
    }
    expect(cities.map(({ time }) => time.getTime())).toEqual(
      cities.map(({ time }) => time.getTime()).sort((a, b) => a - b),
    );
  }
  expect(getTotalityCities("annular-solar-eclipse-2030-06-01")).toEqual([]);
});
