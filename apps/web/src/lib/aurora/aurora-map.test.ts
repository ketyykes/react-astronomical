import { gzipSync } from "node:zlib";

import { expect, test } from "vite-plus/test";

import { parseAuroraMap } from "@/lib/aurora/aurora-map.server";
import { getCoastline } from "@/lib/aurora/coastline";
import {
  type Hemisphere,
  POLAR_MAP_RADIUS,
  PROBABILITY_LEVELS,
  projectToPolarMap,
} from "@/lib/aurora/polar-map";

import { createAuroraMap } from "../../../e2e/fixtures/aurora-sources";

const NOW = new Date("2026-12-28T05:32:00Z");
const HEMISPHERES: Hemisphere[] = ["north", "south"];

type Point = [x: number, y: number];

/** 把只有 M、l、z 的路徑還原成多邊形 */
function readPath(path: string): Point[][] {
  return path
    .split("z")
    .filter(Boolean)
    .map((ring) => {
      const [start, steps] = ring.slice(1).split("l");
      const read = (text: string) => (text.match(/-?\d+/g) ?? []).map(Number);
      let [x, y] = read(start);
      const points: Point[] = [[x, y]];
      const values = read(steps);
      for (let index = 0; index < values.length; index += 2) {
        x += values[index];
        y += values[index + 1];
        points.push([x, y]);
      }
      return points;
    });
}

/** 與瀏覽器預設的 fill-rule（nonzero）相同：繞行數不為 0 即在內部 */
function isInside(rings: Point[][], x: number, y: number) {
  let winding = 0;
  for (const ring of rings) {
    for (const [index, [ax, ay]] of ring.entries()) {
      const [bx, by] = ring[(index + 1) % ring.length];
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) {
        winding += by > ay ? 1 : -1;
      }
    }
  }
  return winding !== 0;
}

function getLevel(value: number) {
  return PROBABILITY_LEVELS.filter((level) => value >= level).at(-1) ?? 0;
}

/** 磁暴時的極光橢圓：中心偏離極點、邊緣陡峭，擴張到緯度 40 度以外 */
function getStormValue(longitude: number, latitude: number) {
  const tilt = 9 * Math.cos(((longitude - 290) * Math.PI) / 180);
  const distance = Math.abs(Math.abs(latitude) + tilt - 53);
  const wave = 1 + 0.2 * Math.sin((longitude * Math.PI) / 12);
  return Math.round(Math.max(0, 95 - (distance * wave) ** 2));
}

// 逐格比對兩個半球，機器忙碌時會超過預設的 5 秒
test("aurora_map_matches_model_cells", { timeout: 30_000 }, () => {
  const sources: [string, ReturnType<typeof createAuroraMap>, number][] = [
    ["真實樣本", createAuroraMap(NOW), 2500],
    ["磁暴", createAuroraMap(NOW, getStormValue), 7000],
  ];

  for (const [name, body, maxBytes] of sources) {
    const { areas } = parseAuroraMap(body);
    const values = new Map(body.coordinates.map(([lon, lat, value]) => [`${lon},${lat}`, value]));

    for (const hemisphere of HEMISPHERES) {
      const label = `${name} ${hemisphere}`;
      const sign = hemisphere === "north" ? 1 : -1;
      const levels = areas[hemisphere].map(({ minProbability, path }) => ({
        minProbability,
        rings: readPath(path),
      }));
      expect(levels.length, label).toBeGreaterThan(1);

      // 每個格點最高的一層就是它的級距；極點是同一點，由模型的 360 筆取一筆
      const mismatches: string[] = [];
      for (let distance = 1; distance <= 50; distance += 1) {
        for (let longitude = 0; longitude < 360; longitude += 1) {
          const latitude = sign * (90 - distance);
          const { x, y } = projectToPolarMap({ latitude, longitude }, hemisphere);
          const drawn =
            levels.filter(({ rings }) => isInside(rings, x, y)).at(-1)?.minProbability ?? 0;
          if (drawn !== getLevel(values.get(`${longitude},${latitude}`)!)) {
            mismatches.push(`${latitude},${longitude}`);
          }
        }
      }
      expect(mismatches, label).toEqual([]);

      const size = gzipSync(JSON.stringify(areas[hemisphere])).length;
      expect(size, label).toBeLessThan(maxBytes);
    }
  }
});

test("aurora_areas_cross_prime_meridian_and_poles", () => {
  // 跨越 0 度經線的一塊仍是一個封閉的外框
  const crossing = parseAuroraMap(
    createAuroraMap(NOW, (longitude, latitude) =>
      (longitude >= 350 || longitude <= 10) && Math.abs(latitude) >= 60 && Math.abs(latitude) <= 70
        ? 12
        : 0,
    ),
  );
  for (const hemisphere of HEMISPHERES) {
    // 沒有達到的級距不列出
    expect(crossing.areas[hemisphere].map(({ minProbability }) => minProbability)).toEqual([5, 10]);
    for (const { path } of crossing.areas[hemisphere]) {
      expect(path.match(/M/g)).toHaveLength(1);
    }
  }

  // 蓋住極點的一塊，極點在內部而且沒有多餘的外框；環狀則有內外兩圈，極點不在內部
  const getAreas = (getValue: (latitude: number) => number) =>
    parseAuroraMap(createAuroraMap(NOW, (_, latitude) => getValue(Math.abs(latitude)))).areas;
  const cap = getAreas((latitude) => (latitude >= 80 ? 6 : 0));
  const ring = getAreas((latitude) => (latitude >= 65 && latitude <= 75 ? 6 : 0));
  for (const hemisphere of HEMISPHERES) {
    const capRings = readPath(cap[hemisphere][0].path);
    expect(capRings).toHaveLength(1);
    expect(isInside(capRings, 0.1, 0.1)).toBe(true);
    const ringRings = readPath(ring[hemisphere][0].path);
    expect(ringRings).toHaveLength(2);
    expect(isInside(ringRings, 0.1, 0.1)).toBe(false);
  }

  // 整張地圖都沒有達到最低級距
  expect(getAreas(() => 4)).toEqual({ north: [], south: [] });
});

test("polar_projection_keeps_orientation", () => {
  const project = (latitude: number, longitude: number, hemisphere: Hemisphere) => {
    const { x, y } = projectToPolarMap({ latitude, longitude }, hemisphere);
    return [Math.round(x) + 0, Math.round(y) + 0];
  };
  const edge = POLAR_MAP_RADIUS;
  // 從北極上方往下看：本初子午線朝下，東經 90 度在右
  expect(project(90, 0, "north")).toEqual([0, 0]);
  expect(project(40, 0, "north")).toEqual([0, edge]);
  expect(project(40, 90, "north")).toEqual([edge, 0]);
  expect(project(40, -90, "north")).toEqual([-edge, 0]);
  // 從南極上方往下看時東西相反轉：本初子午線朝上，東經 90 度仍在右
  expect(project(-90, 0, "south")).toEqual([0, 0]);
  expect(project(-40, 0, "south")).toEqual([0, -edge]);
  expect(project(-40, 90, "south")).toEqual([edge, 0]);
  expect(project(-40, 180, "south")).toEqual([0, edge]);
  // 與極點的距離和緯度差成正比
  expect(project(65, 90, "north")).toEqual([edge / 2, 0]);
});

test("coastline_matches_known_places", () => {
  const places: [string, number, number, boolean][] = [
    ["格陵蘭", 72, -40, true],
    ["西伯利亞", 65, 100, true],
    ["楚科奇半島（東經 180 度以東）", 66.5, -175, true],
    ["加拿大北部", 62, -110, true],
    ["北極點", 89.9, 0, false],
    ["挪威海", 68, 2, false],
    ["白令海", 57, 179, false],
    ["南極點", -89.9, 0, true],
    ["東南極", -78, 100, true],
    ["羅斯海", -74, -175, false],
    ["南冰洋", -58, 20, false],
    ["紐西蘭南島", -45.2, 169.5, true],
    ["塔斯馬尼亞", -42.2, 146.5, true],
  ];
  for (const [name, latitude, longitude, isLand] of places) {
    const hemisphere = latitude > 0 ? "north" : "south";
    const { x, y } = projectToPolarMap({ latitude, longitude }, hemisphere);
    expect(isInside(readPath(getCoastline(hemisphere)), x, y), name).toBe(isLand);
  }

  for (const hemisphere of HEMISPHERES) {
    const path = getCoastline(hemisphere);
    expect(gzipSync(path).length, hemisphere).toBeLessThan(3500);
    // 原始資料在 180 度經線切開，接合後不可留下沿著經線的長邊；兩側的精度是半度，會差一小段
    const isOnSeam = ([x, y]: Point) =>
      Math.abs(x) <= 1 && (hemisphere === "north" ? y < -100 : y > 50);
    for (const ring of readPath(path)) {
      for (const [index, point] of ring.entries()) {
        const next = ring[(index + 1) % ring.length];
        if (isOnSeam(point) && isOnSeam(next)) {
          expect(Math.abs(point[1] - next[1]), `${hemisphere} ${point}`).toBeLessThanOrEqual(5);
        }
      }
    }
  }
});

test("place_probabilities_use_overhead_and_poleward_cells", () => {
  const values: Record<string, number> = {
    // 黃刀鎮 62.45、-114.37：最接近的格點是北緯 62、東經 246
    "246,62": 8,
    "246,66": 40,
    // 往北超過 5 度、往南與隔壁經度都不算
    "246,68": 90,
    "246,61": 80,
    "247,64": 70,
    // 荷巴特 -42.88、147.33：往南極方向找
    "147,-43": 3,
    "147,-47": 21,
    "147,-49": 60,
    "147,-41": 50,
  };
  const { places, observedAt, forecastAt } = parseAuroraMap(
    createAuroraMap(NOW, (longitude, latitude) => values[`${longitude},${latitude}`] ?? 0),
  );
  expect(places.yellowknife).toEqual({ overhead: 8, poleward: 40 });
  expect(places.hobart).toEqual({ overhead: 3, poleward: 21 });
  expect(places.tromso).toEqual({ overhead: 0, poleward: 0 });
  expect(observedAt).toEqual(new Date("2026-12-28T05:22:00Z"));
  expect(forecastAt).toEqual(new Date("2026-12-28T06:22:00Z"));
});

test("invalid_aurora_map_is_rejected", () => {
  const body = createAuroraMap(NOW);
  const { coordinates } = body;
  const replaceFirst = (cell: unknown) => ({
    ...body,
    coordinates: [cell, ...coordinates.slice(1)],
  });
  const invalid: [string, unknown][] = [
    ["錯誤訊息", { message: "error" }],
    ["少一格", { ...body, coordinates: coordinates.slice(1) }],
    ["同一格重複，另一格缺少", replaceFirst(coordinates[1])],
    ["機率超過 100", replaceFirst([0, -90, 101])],
    ["機率是空值", replaceFirst([0, -90, null])],
    ["經度超出範圍", replaceFirst([360, -90, 0])],
    ["格子不是陣列", replaceFirst(0)],
    ["時刻不是日期", { ...body, "Forecast Time": "unknown" }],
    ["欄位順序改變", { ...body, "Data Format": "[Latitude, Longitude, Aurora]" }],
  ];
  for (const [reason, value] of invalid) {
    expect(() => parseAuroraMap(value), reason).toThrow();
  }
});
