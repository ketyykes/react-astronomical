import z from "zod";

import { AURORA_PLACES, type AuroraPlace, type AuroraPlaceId } from "@/lib/aurora/places";
import {
  type Hemisphere,
  POLAR_MAP_DEGREES,
  PROBABILITY_LEVELS,
  projectToPolarMap,
  toPolarPath,
} from "@/lib/aurora/polar-map";

const LONGITUDES = 360;
const LATITUDES = 181;
// 往極地方向尋找最大機率的範圍（度）
const POLEWARD_DEGREES = 5;

export interface ProbabilityArea {
  minProbability: number;
  // 機率達到 minProbability 的所有範圍，包含更高的級距；由低到高依序疊上去
  path: string;
}

export interface PlaceProbability {
  // 當地上空的機率（%）
  overhead: number;
  // 當地到往極地方向 5 度之間的最大機率（%），極光在遠處時會出現在天邊
  poleward: number;
}

export interface AuroraMap {
  // 模型採用的太陽風觀測時間
  observedAt: Date;
  // 機率對應的時刻，約在觀測後一小時
  forecastAt: Date;
  // 沒有任何地方達到的級距不列出
  areas: Record<Hemisphere, ProbabilityArea[]>;
  places: Record<AuroraPlaceId, PlaceProbability>;
}

const mapSchema = z.object({
  "Observation Time": z.iso.datetime(),
  "Forecast Time": z.iso.datetime(),
  "Data Format": z.literal("[Longitude, Latitude, Aurora]"),
  coordinates: z.array(z.unknown()).length(LONGITUDES * LATITUDES),
});

type Grid = Uint8Array;

function getValue(grid: Grid, longitude: number, latitude: number) {
  const column = ((Math.round(longitude) % LONGITUDES) + LONGITUDES) % LONGITUDES;
  return grid[(Math.round(latitude) + 90) * LONGITUDES + column];
}

// 六萬多格若逐格以 Zod 驗證，會多花數倍的 CPU 時間，因此自行檢查；每一格都要剛好出現一次
function readGrid(cells: unknown[]): Grid {
  const grid = new Uint8Array(LONGITUDES * LATITUDES);
  const seen = new Uint8Array(LONGITUDES * LATITUDES);
  for (const cell of cells) {
    const [longitude, latitude, value] = Array.isArray(cell) ? cell : [];
    const isValid =
      Number.isInteger(longitude) &&
      Number.isInteger(latitude) &&
      Number.isInteger(value) &&
      longitude >= 0 &&
      longitude < LONGITUDES &&
      Math.abs(latitude) <= 90 &&
      value >= 0 &&
      value <= 100;
    const index = (latitude + 90) * LONGITUDES + longitude;
    if (!isValid || seen[index]) {
      throw new Error(`Aurora map has an invalid cell: ${JSON.stringify(cell)}`);
    }
    grid[index] = value;
    seen[index] = 1;
  }
  return grid;
}

/** 半球的機率，第一列是極點，往外每列一度；極點與地圖邊緣外的一列先整理好，描外框時不必另外判斷 */
function createField(grid: Grid, hemisphere: Hemisphere): Uint8Array {
  const sign = hemisphere === "north" ? 1 : -1;
  // 邊緣外維持 0，外框才會在那裡封閉
  const field = new Uint8Array((POLAR_MAP_DEGREES + 2) * LONGITUDES);
  for (let distance = 0; distance <= POLAR_MAP_DEGREES; distance += 1) {
    const start = (sign * (90 - distance) + 90) * LONGITUDES;
    field.set(grid.subarray(start, start + LONGITUDES), distance * LONGITUDES);
  }
  // 極點是同一點，來源的 360 筆卻不一定相同，一律用第一筆
  return field.fill(field[0], 0, LONGITUDES);
}

/**
 * 機率達到 level 的範圍外框，以等值線（marching squares）沿格點之間描出。
 *
 * 經度頭尾相接，因此跨越 0 度經線的範圍不會斷開。每條網格邊至多有一個交點：
 * 外框由 entry 邊進入一個方格、從 exit 邊離開，再接到隔壁方格的 entry。
 */
function traceArea(field: Uint8Array, hemisphere: Hemisphere, level: number): string {
  const sign = hemisphere === "north" ? 1 : -1;
  const exits = new Map<number, number>();
  for (let distance = 0; distance <= POLAR_MAP_DEGREES; distance += 1) {
    for (let longitude = 0; longitude < LONGITUDES; longitude += 1) {
      const node = distance * LONGITUDES + longitude;
      const nextNode = distance * LONGITUDES + ((longitude + 1) % LONGITUDES);
      const isInside = field[node] >= level;
      const isNextInside = field[nextNode] >= level;
      const isOuterNextInside = field[nextNode + LONGITUDES] >= level;
      const isOuterInside = field[node + LONGITUDES] >= level;
      if (
        isInside === isNextInside &&
        isInside === isOuterNextInside &&
        isInside === isOuterInside
      ) {
        continue;
      }
      const corners = [isInside, isNextInside, isOuterNextInside, isOuterInside];
      // 每個格點有兩條邊：往東（偶數）與往外（奇數）；第 n 條邊連接第 n 與 n + 1 個角
      const edges = [node * 2, nextNode * 2 + 1, (node + LONGITUDES) * 2, node * 2 + 1];
      for (let entry = 0; entry < 4; entry += 1) {
        if (corners[entry] || !corners[(entry + 1) % 4]) {
          continue;
        }
        let exit = (entry + 1) % 4;
        while (corners[(exit + 1) % 4]) {
          exit = (exit + 1) % 4;
        }
        exits.set(edges[entry], edges[exit]);
      }
    }
  }

  // 機率都是整數，以 level - 0.5 為界，交點不會落在格點上
  const getCrossing = (edge: number) => {
    const isOutward = edge % 2;
    const node = (edge - isOutward) / 2;
    const longitude = node % LONGITUDES;
    const distance = (node - longitude) / LONGITUDES;
    const from = field[node];
    const to = isOutward
      ? field[node + LONGITUDES]
      : field[distance * LONGITUDES + ((longitude + 1) % LONGITUDES)];
    // 太靠近格點時，座標取整後可能跑到格點的另一側
    const ratio = Math.min(Math.max((level - 0.5 - from) / (to - from), 0.2), 0.8);
    return projectToPolarMap(
      {
        latitude: sign * (90 - distance - (isOutward ? ratio : 0)),
        longitude: longitude + (isOutward ? 0 : ratio),
      },
      hemisphere,
    );
  };

  let path = "";
  for (const start of exits.keys()) {
    const ring = [];
    let edge = start;
    while (exits.has(edge)) {
      const next = exits.get(edge)!;
      exits.delete(edge);
      ring.push(getCrossing(edge));
      edge = next;
    }
    path += toPolarPath(ring);
  }
  return path;
}

function createAreas(grid: Grid, hemisphere: Hemisphere): ProbabilityArea[] {
  const field = createField(grid, hemisphere);
  return PROBABILITY_LEVELS.map((minProbability) => ({
    minProbability,
    path: traceArea(field, hemisphere, minProbability),
  })).filter(({ path }) => path);
}

function getPlaceProbability(grid: Grid, { latitude, longitude }: AuroraPlace): PlaceProbability {
  const poleward = Array.from({ length: POLEWARD_DEGREES + 1 }, (_, degrees) =>
    getValue(grid, longitude, latitude + Math.sign(latitude) * degrees),
  );
  return { overhead: poleward[0], poleward: Math.max(...poleward) };
}

/** 解析 NOAA 的極光機率模型，只留下繪圖與各地點需要的結果；格式不符時拋出錯誤 */
export function parseAuroraMap(body: unknown): AuroraMap {
  const source = mapSchema.parse(body);
  const grid = readGrid(source.coordinates);
  return {
    observedAt: new Date(source["Observation Time"]),
    forecastAt: new Date(source["Forecast Time"]),
    areas: { north: createAreas(grid, "north"), south: createAreas(grid, "south") },
    places: Object.fromEntries(
      AURORA_PLACES.map((place) => [place.id, getPlaceProbability(grid, place)]),
    ) as Record<AuroraPlaceId, PlaceProbability>,
  };
}
