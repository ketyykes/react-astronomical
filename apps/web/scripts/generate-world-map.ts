// 重新產生世界陸地外框 src/lib/world/land-path.json 與地區代碼網格 src/lib/world/region-grid.json
// 資料來自 Natural Earth（公共領域，https://www.naturalearthdata.com），執行時下載，不存進儲存庫
// 修改海域對照表或簡化程度後，在儲存庫任一位置執行：node apps/web/scripts/generate-world-map.ts
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { runnerImport } from "vite";

type Position = [longitude: number, latitude: number];
type Ring = Position[];

interface Feature {
  properties: Record<string, string>;
  geometry:
    | { type: "Polygon"; coordinates: Ring[] }
    | { type: "MultiPolygon"; coordinates: Ring[][] };
}

interface Area {
  code: string;
  rings: Ring[];
  west: number;
  east: number;
  south: number;
  north: number;
}

const SOURCE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson";

// 簡化外框：容許偏差與要略去的小島面積，單位為地圖座標
const TOLERANCE = 0.7;
const MIN_AREA = 4;

const CELL_DEGREES = 2;
// 每格取 5×5 點；陸地達四分之一就算陸地，否則台灣北部這類沿海的格子會被當成海洋
const SAMPLES = 5;
const MIN_LAND_SHARE = 0.25;

// Natural Earth 的海域名稱合併成常見的海洋；沒列到的名稱會中止執行
const SEAS: Record<string, string[]> = {
  "arctic-ocean": [
    "Arctic Ocean",
    "Amundsen Gulf",
    "Baffin Bay",
    "Barents Sea",
    "Beaufort Sea",
    "Chukchi Sea",
    "Greenland Sea",
    "Kara Sea",
    "Laptev Sea",
    "Melville Bay",
    "Norwegian Sea",
    "The North Western Passages",
    "Viscount Melville Sound",
    "White Sea",
  ],
  "southern-ocean": [
    "SOUTHERN OCEAN",
    "Amundsen Sea",
    "Bellingshausen Sea",
    "Drake Passage",
    "Ross Sea",
    "Scotia Sea",
    "Weddell Sea",
  ],
  "north-atlantic": [
    "North Atlantic Ocean",
    "Bay of Biscay",
    "Bay of Fundy",
    "Bristol Channel",
    "Chesapeake Bay",
    "Davis Strait",
    "English Channel",
    "Gulf of Maine",
    "Gulf of Saint Lawrence",
    "Inner Seas",
    "Irish Sea",
    "Labrador Sea",
    "Sargasso Sea",
  ],
  "south-atlantic": ["South Atlantic Ocean", "Golfo San Jorge", "Río de la Plata"],
  "north-pacific": [
    "North Pacific Ocean",
    "Cook Inlet",
    "Golfo de California",
    "Golfo de Panamá",
    "Gulf of Alaska",
    "Inner Sea",
  ],
  "south-pacific": ["South Pacific Ocean", "Bay of Plenty", "Bismarck Sea", "Solomon Sea"],
  "indian-ocean": [
    "INDIAN OCEAN",
    "Great Australian Bight",
    "Gulf of Mannar",
    "Laccadive Sea",
    "Mozambique Channel",
  ],
  "andaman-sea": ["Andaman Sea", "Strait of Malacca"],
  "arabian-sea": ["Arabian Sea", "Gulf of Aden", "Gulf of Kutch", "Gulf of Oman"],
  "arafura-sea": ["Arafura Sea", "Gulf of Carpentaria", "Timor Sea"],
  "baltic-sea": ["Baltic Sea", "Gulf of Bothnia", "Gulf of Finland"],
  "banda-sea": ["Banda Sea", "Ceram Sea"],
  "bay-of-bengal": ["Bay of Bengal"],
  "bering-sea": ["Bering Sea", "Bristol Bay"],
  "black-sea": ["Black Sea"],
  "caribbean-sea": ["Caribbean Sea", "Gulf of Honduras"],
  "caspian-sea": ["Caspian Sea"],
  "celebes-sea": ["Celebes Sea", "Molucca Sea"],
  "coral-sea": ["Coral Sea", "Great Barrier Reef"],
  "east-china-sea": ["East China Sea"],
  "gulf-of-guinea": ["Gulf of Guinea"],
  "gulf-of-mexico": ["Gulf of Mexico", "Bahía de Campeche", "Straits of Florida"],
  "hudson-bay": ["Hudson Bay", "Hudson Strait", "James Bay", "Ungava Bay"],
  "java-sea": ["Java Sea", "Makassar Strait"],
  "mediterranean-sea": [
    "Mediterranean Sea",
    "Adriatic Sea",
    "Aegean Sea",
    "Balearic Sea",
    "Golfe du Lion",
    "Ionian Sea",
    "Strait of Gibraltar",
    "Tyrrhenian Sea",
  ],
  "north-sea": ["North Sea"],
  "persian-gulf": ["Persian Gulf"],
  "philippine-sea": ["Philippine Sea", "Luzon Strait"],
  "red-sea": ["Red Sea"],
  "sea-of-japan": ["Sea of Japan", "Korea Strait"],
  "sea-of-okhotsk": ["Sea of Okhotsk", "Shelikhova Gulf"],
  "south-china-sea": [
    "South China Sea",
    "Gulf of Thailand",
    "Gulf of Tonkin",
    "Strait of Singapore",
  ],
  "sulu-sea": ["Sulu Sea"],
  "taiwan-strait": ["Taiwan Strait"],
  "tasman-sea": ["Tasman Sea"],
  "yellow-sea": ["Yellow Sea", "Bo Hai"],
};

const root = fileURLToPath(new URL("..", import.meta.url));
const { module: track } = await runnerImport<typeof import("../src/lib/astronomy/iss-track")>(
  "./src/lib/astronomy/iss-track.ts",
  { root, resolve: { tsconfigPaths: true } },
);

async function loadFeatures(name: string): Promise<Feature[]> {
  const response = await fetch(`${SOURCE}/${name}.geojson`);
  if (!response.ok) {
    throw new Error(`無法下載 ${name}：${response.status}`);
  }
  return (await response.json()).features;
}

function getPolygons({ geometry }: Feature): Ring[][] {
  return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
}

// --- 陸地外框 ---

// Douglas–Peucker：保留離首尾連線最遠的點，直到偏差都在容許範圍內
function simplify(points: Position[]): Position[] {
  const [ax, ay] = points[0];
  const [bx, by] = points[points.length - 1];
  const length = Math.hypot(bx - ax, by - ay);
  let farthest = 0;
  let farthestDistance = 0;
  for (const [index, [x, y]] of points.entries()) {
    // 封閉的環首尾同一點，改用到該點的距離
    const distance =
      length === 0
        ? Math.hypot(x - ax, y - ay)
        : Math.abs((by - ay) * (x - ax) - (bx - ax) * (y - ay)) / length;
    if (distance > farthestDistance) {
      farthest = index;
      farthestDistance = distance;
    }
  }
  if (farthestDistance <= TOLERANCE) {
    return [points[0], points[points.length - 1]];
  }
  return [
    ...simplify(points.slice(0, farthest + 1)).slice(0, -1),
    ...simplify(points.slice(farthest)),
  ];
}

function getArea(ring: Position[]) {
  let sum = 0;
  for (const [index, [x, y]] of ring.entries()) {
    const [nextX, nextY] = ring[(index + 1) % ring.length];
    sum += x * nextY - nextX * y;
  }
  return Math.abs(sum) / 2;
}

// 內環（裏海）與外環方向相反，合併成單一路徑後以預設的 fill-rule 填色即為孔洞
function toPath(ring: Ring) {
  const projected = ring.map(([longitude, latitude]): Position => {
    const { x, y } = track.projectToMap({ latitude, longitude });
    return [x, y];
  });
  if (getArea(projected) < MIN_AREA) {
    return "";
  }
  const points = simplify(projected)
    .map(([x, y]): Position => [Math.round(x), Math.round(y)])
    .filter(
      ([x, y], index, all) => index === 0 || x !== all[index - 1][0] || y !== all[index - 1][1],
    )
    // 末點與起點相同，由 z 封閉
    .slice(0, -1);
  const steps = points
    .slice(1)
    .map(([x, y], index) => `${x - points[index][0]} ${y - points[index][1]}`);
  return `M${points[0].join(" ")}l${steps.join(" ").replaceAll(" -", "-")}z`;
}

// --- 地區網格 ---

function toArea(code: string, rings: Ring[]): Area {
  const longitudes = rings[0].map(([longitude]) => longitude);
  const latitudes = rings[0].map(([, latitude]) => latitude);
  return {
    code,
    rings,
    west: Math.min(...longitudes),
    east: Math.max(...longitudes),
    south: Math.min(...latitudes),
    north: Math.max(...latitudes),
  };
}

// 射線法：向東的水平線與邊界相交奇數次即在內部，孔洞的環會抵銷
function contains({ rings, west, east, south, north }: Area, [x, y]: Position) {
  if (x < west || x > east || y < south || y > north) {
    return false;
  }
  let inside = false;
  for (const ring of rings) {
    for (let index = 1; index < ring.length; index += 1) {
      const [ax, ay] = ring[index - 1];
      const [bx, by] = ring[index];
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) {
        inside = !inside;
      }
    }
  }
  return inside;
}

function getCountryCode({ NAME, ISO_A2_EH }: Feature["properties"]) {
  // Natural Earth 把這兩地獨立列出，但沒有 ISO 代碼
  if (NAME === "Somaliland") return "SO";
  if (NAME === "N. Cyprus") return "CY";
  return ISO_A2_EH;
}

function getLandCode(countries: Area[], point: Position) {
  const code = countries.find((country) => contains(country, point))?.code;
  const [longitude, latitude] = point;
  // Natural Earth 依實際控制劃分有主權爭議的地方，這裡改用地理名稱：西撒哈拉為 EH，克里米亞歸入黑海
  if (code === "MA" && latitude < 27.67) {
    return "EH";
  }
  if (code === "RU" && longitude > 32 && longitude < 36.6 && latitude > 44 && latitude < 46.3) {
    return undefined;
  }
  // 錫亞琴冰川沒有代碼，由同一格的其他取樣點決定
  return code === "-99" ? undefined : code;
}

function getMostCommon(codes: string[]) {
  const counts = new Map<string, number>();
  for (const code of codes) {
    counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

// 固定代碼的格子，不由取樣決定：台灣海峽太窄，會被沿岸陸地或南海蓋過；
// 地中海東岸一格橫跨數個有主權爭議的地方，只用地理名稱
const FIXED_CELLS = [
  { code: "taiwan-strait", south: 22, north: 26, west: 118, east: 120 },
  { code: "levant", south: 30, north: 34, west: 34, east: 36 },
];

function getCellCode(countries: Area[], seas: Area[], west: number, north: number) {
  const fixed = FIXED_CELLS.find(
    (cell) => west >= cell.west && west < cell.east && north > cell.south && north <= cell.north,
  );
  if (fixed) {
    return fixed.code;
  }
  const landCodes: string[] = [];
  const seaCodes: string[] = [];
  for (let row = 0; row < SAMPLES; row += 1) {
    for (let column = 0; column < SAMPLES; column += 1) {
      const point: Position = [
        west + ((column + 0.5) / SAMPLES) * CELL_DEGREES,
        north - ((row + 0.5) / SAMPLES) * CELL_DEGREES,
      ];
      const landCode = getLandCode(countries, point);
      const seaCode = seas.find((sea) => contains(sea, point))?.code;
      if (landCode) {
        landCodes.push(landCode);
      } else if (seaCode) {
        seaCodes.push(seaCode);
      }
    }
  }
  if (landCodes.length >= MIN_LAND_SHARE * SAMPLES ** 2) {
    return getMostCommon(landCodes);
  }
  return getMostCommon(seaCodes);
}

function toVector(row: number, column: number) {
  const latitude = ((90 - (row + 0.5) * CELL_DEGREES) * Math.PI) / 180;
  const longitude = (((column + 0.5) * CELL_DEGREES - 180) * Math.PI) / 180;
  return [
    Math.cos(latitude) * Math.cos(longitude),
    Math.cos(latitude) * Math.sin(longitude),
    Math.sin(latitude),
  ];
}

function buildGrid(countries: Area[], seas: Area[]): string[][] {
  const cells = Array.from({ length: 180 / CELL_DEGREES }, (_, row) =>
    Array.from({ length: 360 / CELL_DEGREES }, (_, column) =>
      getCellCode(countries, seas, column * CELL_DEGREES - 180, 90 - row * CELL_DEGREES),
    ),
  );
  const seaCells = cells.flatMap((codes, row) =>
    codes.flatMap((code, column) =>
      code && code in SEAS ? [{ code, vector: toVector(row, column) }] : [],
    ),
  );
  // 不屬於任何國家或海域的格子歸入最近的海洋
  return cells.map((codes, row) =>
    codes.map((code, column) => {
      if (code) {
        return code;
      }
      const vector = toVector(row, column);
      const getCloseness = (other: number[]) =>
        other.reduce((sum, value, axis) => sum + value * vector[axis], 0);
      return seaCells.reduce((nearest, cell) =>
        getCloseness(cell.vector) > getCloseness(nearest.vector) ? cell : nearest,
      ).code;
    }),
  );
}

// 每列由西向東寫成「代碼序號*連續格數」，只有一格時省略格數
function encodeRow(row: string[], codes: string[]) {
  const runs: { code: string; length: number }[] = [];
  for (const code of row) {
    const last = runs.at(-1);
    if (last?.code === code) {
      last.length += 1;
    } else {
      runs.push({ code, length: 1 });
    }
  }
  return runs
    .map(({ code, length }) => `${codes.indexOf(code)}${length > 1 ? `*${length}` : ""}`)
    .join(" ");
}

function writeJson(name: string, data: object) {
  writeFileSync(
    new URL(`../src/lib/world/${name}.json`, import.meta.url),
    `${JSON.stringify(data, null, 2)}\n`,
  );
}

const land = await loadFeatures("ne_110m_land");
const path = land.flatMap(getPolygons).flat().map(toPath).join("");
writeJson("land-path", { path });
console.log(`已寫入陸地外框，${path.length} 個字元`);

const countries = (await loadFeatures("ne_50m_admin_0_countries")).flatMap((feature) =>
  getPolygons(feature).map((rings) => toArea(getCountryCode(feature.properties), rings)),
);
const seaCodes = new Map(
  Object.entries(SEAS).flatMap(([code, names]) => names.map((name) => [name, code])),
);
const seas = (await loadFeatures("ne_50m_geography_marine_polys"))
  .filter((feature) => feature.properties.featurecla !== "river")
  .flatMap((feature) => {
    const code = seaCodes.get(feature.properties.name);
    if (!code) {
      throw new Error(`海域沒有對應的代碼：${feature.properties.name}`);
    }
    return getPolygons(feature).map((rings) => toArea(code, rings));
  });
const grid = buildGrid(countries, seas);
const codes = [...new Set(grid.flat())].sort();
writeJson("region-grid", { codes, rows: grid.map((row) => encodeRow(row, codes)) });
console.log(`已寫入地區網格，${codes.length} 個代碼`);
