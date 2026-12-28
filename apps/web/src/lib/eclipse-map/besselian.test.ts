import { describe, expect, test } from "vite-plus/test";

import type { SolarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { getEclipses } from "@/lib/astronomy/eclipses.server";
import { CITIES } from "@/lib/cities";
import { getAxisPoint, getLocalCircumstances } from "@/lib/eclipse-map/besselian";
import { findEclipseMap } from "@/lib/eclipse-map/eclipse-map.server";
import { getLongestPlace, getPathRegions } from "@/lib/eclipse-map/eclipse-regions";
import { createGlobeProjection } from "@/lib/eclipse-map/globe-projection";

const SECOND = 1000;
const EARTH_RADIUS_KM = 6371;
const RADIANS = Math.PI / 180;

const solarEclipses = getEclipses(new Date("2026-01-01"), new Date("2051-01-01")).filter(
  (eclipse): eclipse is SolarEclipse => eclipse.type === "solar",
);

type Position = [latitude: number, longitude: number];

function getMap(date: string) {
  const map = findEclipseMap(solarEclipses.find(({ slug }) => slug.endsWith(date))!.slug);
  return map!;
}

function toVector([latitude, longitude]: Position) {
  const radius = Math.cos(latitude * RADIANS);
  return [
    radius * Math.cos(longitude * RADIANS),
    radius * Math.sin(longitude * RADIANS),
    Math.sin(latitude * RADIANS),
  ];
}

/** 資料檔中的一條線，例如 `35.36 5.11 35.23 6.35` */
function readLine(text: string): Position[] {
  const values = text.split(" ").map(Number);
  return Array.from({ length: values.length / 2 }, (_, index) => [
    values[index * 2],
    values[index * 2 + 1],
  ]);
}

/** 還原只有 M、l、z 的路徑 */
function readRings(path: string): Position[][] {
  return path
    .split("z")
    .filter(Boolean)
    .map((ring) => {
      const values = ring.match(/-?\d+/g)!.map(Number);
      let [x, y] = values;
      const points: Position[] = [[x, y]];
      for (let index = 2; index < values.length; index += 2) {
        x += values[index];
        y += values[index + 1];
        points.push([x, y]);
      }
      return points;
    });
}

function isInside(rings: Position[][], [x, y]: Position): boolean {
  let inside = false;
  for (const ring of rings) {
    for (const [index, [toX, toY]] of ring.entries()) {
      const [fromX, fromY] = ring.at(index - 1)!;
      if (fromY > y !== toY > y && x < fromX + ((y - fromY) / (toY - fromY)) * (toX - fromX)) {
        inside = !inside;
      }
    }
  }
  return inside;
}

/** 點到折線的最短距離，座標可為任意維度 */
function getDistanceToVectors(target: number[], vectors: number[][]) {
  const distances = vectors.slice(1).map((end, index) => {
    const start = vectors[index];
    const step = end.map((value, axis) => value - start[axis]);
    const length = step.reduce((sum, value) => sum + value ** 2, 0);
    const along = step.reduce((sum, value, axis) => sum + value * (target[axis] - start[axis]), 0);
    const ratio = Math.min(1, Math.max(0, along / length));
    return Math.hypot(...target.map((value, axis) => value - start[axis] - ratio * step[axis]));
  });
  return Math.min(...distances);
}

/** 地點到折線的最短距離（公里）；線段很短，以直線近似 */
function getDistanceToLine(place: Position, line: Position[]) {
  return getDistanceToVectors(toVector(place), line.map(toVector)) * EARTH_RADIUS_KM;
}

describe("任意地點看到的日食", () => {
  test("local_circumstances_match_references", () => {
    // 站內各城市的資料由 astronomy-engine 逐一算出，貝塞耳要素算出的結果要一致
    for (const eclipse of solarEclipses) {
      const { elements } = findEclipseMap(eclipse.slug)!;
      for (const { id, latitude, longitude } of CITIES) {
        const label = `${eclipse.slug} ${id}`;
        const expected = eclipse.cities[id];
        const view = getLocalCircumstances(elements, latitude, longitude);
        expect(view.kind, label).toBe(expected?.kind ?? "none");
        if (!expected || view.kind === "none") continue;

        expect(Math.abs(view.obscuration - expected.obscuration), label).toBeLessThan(0.005);
        for (const key of [
          "begin",
          "peak",
          "end",
          "visibleBegin",
          "visibleEnd",
          "totalBegin",
          "totalEnd",
        ] as const) {
          const time = view[key];
          expect(time === undefined, `${label} ${key}`).toBe(expected[key] === undefined);
          if (time !== undefined) {
            const difference = Math.abs(time - Date.parse(expected[key]!));
            expect(difference, `${label} ${key}`).toBeLessThan(5 * SECOND);
          }
        }
      }
    }

    // NASA 路徑表中心線上的持續時間（秒），Fred Espenak，https://eclipse.gsfc.nasa.gov/solar.html
    for (const [date, latitude, longitude, kind, seconds] of [
      ["2026-08-12", 65.172, -25.205, "total", 138.2],
      ["2027-02-06", -35.437, -53.915, "annular", 473.5],
      ["2027-08-02", 25.638, 32.98, "total", 382.7],
      ["2028-07-22", -17.442, 129.777, "total", 306.6],
      ["2033-03-30", 71.695, -155.562, "total", 157],
    ] as const) {
      const view = getLocalCircumstances(getMap(date).elements, latitude, longitude);
      expect(view, date).toMatchObject({ kind });
      if (view.kind === "none") continue;
      expect(Math.abs((view.totalEnd! - view.totalBegin!) / SECOND - seconds), date).toBeLessThan(
        5,
      );
    }

    // 看不到的原因分成兩種：日食時是夜晚（利馬），以及太陽在天上但月影沒有經過（南非以南的海上）
    const { elements } = getMap("2027-08-02");
    expect(getLocalCircumstances(elements, -12, -77)).toEqual({ kind: "none", isNight: true });
    expect(getLocalCircumstances(elements, -45, 20)).toEqual({ kind: "none", isNight: false });
  });

  test("local_circumstances_stop_at_horizon", () => {
    const { elements } = getMap("2027-08-02");
    const getView = (latitude: number, longitude: number) => {
      const view = getLocalCircumstances(elements, latitude, longitude);
      if (view.kind === "none") throw new Error("這裡應該看得到日食");
      return view;
    };

    // 大西洋的路徑起點：全食途中日出，太陽還有一部分時間在地平線下
    const sunrise = getView(27.8, -45);
    expect(sunrise.kind).toBe("total");
    expect(sunrise.visibleBegin).toBeGreaterThan(sunrise.totalBegin!);
    expect(sunrise.visibleBegin).toBeLessThan(sunrise.totalEnd!);
    expect(sunrise.visibleEnd).toBe(sunrise.end);
    // 印度洋的路徑終點：全食途中日落
    const sunset = getView(-12.6, 90.8);
    expect(sunset.kind).toBe("total");
    expect(sunset.visibleBegin).toBe(sunset.begin);
    expect(sunset.visibleEnd).toBeGreaterThan(sunset.totalBegin!);
    expect(sunset.visibleEnd).toBeLessThan(sunset.totalEnd!);

    // 再往外的地點，全食完全在地平線下，只看得到日出後或日落前的偏食
    for (const [latitude, longitude] of [
      [27.6, -45.6],
      [-12.9, 91.5],
    ]) {
      const view = getView(latitude, longitude);
      expect(view.kind).toBe("partial");
      expect(view.obscuration).toBeCloseTo(0.99, 2);
      expect(view.totalBegin).toBeUndefined();
      expect([view.visibleBegin, view.visibleEnd]).toContain(view.peak);
    }
  });
});

describe("路徑資料", () => {
  test("paths_match_nasa_center_lines", () => {
    // NASA 路徑表：https://eclipse.gsfc.nasa.gov/SEpath/SEpath2001/SE2027Aug02Tpath.html（其他日期同規則）
    // 每列為世界時、中心線、北界、南界；全環食的南北界在全食段對調，只比對與兩條界線的最短距離
    const references: Record<string, [string, Position, Position | null, Position | null][]> = {
      "2026-08-12": [
        ["17:22", [78.4833, -27.54], [79.1417, -20.5383], [77.7267, -33.505]],
        ["18:10", [53.3717, -18.0567], [53.5467, -15.5033], [53.1517, -20.485]],
      ],
      "2027-02-06": [
        ["14:28", [-45.345, -91.075], [-43.9567, -90.3317], [-46.7467, -91.9517]],
        ["16:28", [-24.7167, -41.6133], [-23.9083, -42.7333], [-25.535, -40.4717]],
      ],
      "2027-08-02": [
        ["09:00", [35.4767, 3.8183], [36.58, 3.795], [34.3767, 3.8117]],
        ["10:06", [25.6383, 32.98], [26.5817, 33.735], [24.695, 32.2367]],
      ],
      "2028-07-22": [
        ["03:06", [-17.4417, 129.7767], [-16.5117, 130.2333], [-18.3817, 129.3217]],
        ["04:18", [-47.46, 173.6533], [-45.3517, 171.2467], null],
      ],
      "2031-11-14": [
        ["19:44", [13.1767, -166.3317], [13.125, -166.3467], [13.23, -166.315]],
        ["21:20", [-1.5983, -133.765], [-1.7667, -133.805], [-1.43, -133.725]],
      ],
      "2033-03-30": [
        ["17:48", [64.8583, -164.5733], null, [63.9667, -155.965]],
        ["18:02", [71.695, -155.5617], [72.7917, -168.9733], [70.3417, -146.7417]],
      ],
    };
    for (const [date, rows] of Object.entries(references)) {
      const { elements, path } = getMap(date);
      // 2033 年的影子以約 10 度的低角度落在極區，月球位置相差 1 公里，落在地面就差將近 10 公里
      const tolerance = date === "2033-03-30" ? 15 : 5;
      const centerLine = readLine(path!.center!);
      const limits = [path!.north!, path!.south!].map(readLine);
      for (const [time, center, north, south] of rows) {
        const label = `${date} ${time}`;
        expect(getDistanceToLine(center, centerLine), label).toBeLessThan(tolerance);
        for (const limit of [north, south]) {
          if (!limit) continue;
          const distances = limits.map((line) => getDistanceToLine(limit, line));
          expect(Math.min(...distances), label).toBeLessThan(tolerance);
        }

        // 畫面以要素計算月影，也要落在資料檔的中心線上
        const hours = (Date.parse(`${date}T${time}:00Z`) - Date.parse(elements.peak)) / 3_600_000;
        const axis = getAxisPoint(elements, hours);
        expect(axis.isOnEarth, label).toBe(true);
        expect(getDistanceToLine([axis.latitude, axis.longitude], centerLine), label).toBeLessThan(
          5,
        );
      }
    }
  });

  test("center_line_stays_inside_its_own_band", () => {
    for (const eclipse of solarEclipses) {
      const { center, path } = findEclipseMap(eclipse.slug)!;
      if (!path?.center) continue;

      const { project } = createGlobeProjection(center);
      const rings = readRings(path.band);
      // 帶的外框以整數座標記錄，全環食在全食與環食交界處的寬度是 0，容許 2 個單位（約 13 公里）
      const isInBand = (x: number, y: number) =>
        isInside(rings, [x, y]) ||
        rings.some((ring) => getDistanceToVectors([x, y], [...ring, ring[0]]) < 2);
      for (const [latitude, longitude] of readLine(path.center)) {
        const { x, y } = project({ latitude, longitude });
        expect(isInBand(x, y), `${eclipse.slug} ${latitude} ${longitude}`).toBe(true);
      }
    }
  });

  test("path_regions_name_key_places", () => {
    for (const [date, names, englishNames] of [
      ["2027-08-02", ["西班牙", "埃及", "沙烏地阿拉伯"], ["Spain", "Egypt", "Saudi Arabia"]],
      ["2030-06-01", ["希臘", "保加利亞", "日本北海道"], ["Greece", "Bulgaria", "Hokkaido"]],
      ["2046-02-05", ["巴布亞紐幾內亞", "夏威夷"], ["Papua New Guinea", "Hawaii"]],
    ] as const) {
      for (const name of names) expect(getPathRegions(date, "zh-TW"), date).toContain(name);
      for (const name of englishNames) expect(getPathRegions(date, "en"), date).toContain(name);
    }
    expect(getLongestPlace("2027-08-02", "zh-TW")).toBe("埃及路克索附近");
    // 有最久的地點就有地名；日偏食與沒有中心線的日食都沒有
    for (const { slug } of solarEclipses) {
      const hasLongest = Boolean(findEclipseMap(slug)!.path?.longest);
      for (const locale of ["zh-TW", "en"] as const) {
        expect(getLongestPlace(slug, locale) !== null, `${slug} ${locale}`).toBe(hasLongest);
      }
    }
  });

  test("every_solar_eclipse_has_a_map", () => {
    expect(solarEclipses).toHaveLength(56);
    for (const eclipse of solarEclipses) {
      const map = findEclipseMap(eclipse.slug);
      expect(map, eclipse.slug).not.toBeNull();
      const { path, areas } = map!;
      const regions = [getPathRegions(eclipse.slug, "zh-TW"), getPathRegions(eclipse.slug, "en")];
      expect(areas.length, eclipse.slug).toBeGreaterThan(0);
      // 送到瀏覽器的只有這一次日食；畫面用到的路徑要維持精簡
      const drawing = [path?.band, path?.centerPath, ...areas.map((area) => area.path)].join("");
      expect(drawing.length, eclipse.slug).toBeLessThan(9000);

      if (eclipse.kind === "partial") {
        expect(path, eclipse.slug).toBeNull();
        expect(regions, eclipse.slug).toEqual([null, null]);
        continue;
      }
      expect(path!.band, eclipse.slug).toMatch(/^M.*z$/i);
      expect(regions.every(Boolean), eclipse.slug).toBe(true);
      for (const line of [path!.center, path!.north, path!.south]) {
        if (line === null) continue;
        const { length } = readLine(line);
        expect(length, eclipse.slug).toBeGreaterThanOrEqual(60);
        expect(length, eclipse.slug).toBeLessThanOrEqual(100);
      }
    }
    // 月食沒有路徑
    expect(findEclipseMap("total-lunar-eclipse-2028-12-31")).toBeNull();
  });
});
