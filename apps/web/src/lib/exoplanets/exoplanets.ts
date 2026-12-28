/** 發現方法，順序與資料檔的編號相同；值是 NASA Exoplanet Archive 的寫法 */
export const DISCOVERY_METHODS = {
  transit: "Transit",
  radialVelocity: "Radial Velocity",
  microlensing: "Microlensing",
  imaging: "Imaging",
  transitTiming: "Transit Timing Variations",
  eclipseTiming: "Eclipse Timing Variations",
  astrometry: "Astrometry",
  orbitalBrightness: "Orbital Brightness Modulation",
  pulsarTiming: "Pulsar Timing",
  pulsationTiming: "Pulsation Timing Variations",
  diskKinematics: "Disk Kinematics",
} as const;

export type DiscoveryMethod = keyof typeof DISCOVERY_METHODS;

/** 除了名稱與發現的年份、方法，其他資料都可能還沒有，以 null 表示 */
export interface Exoplanet {
  // 網址使用的代碼
  id: string;
  // 資料庫的名稱，例如 Proxima Cen b
  name: string;
  // 光年
  distance: number | null;
  // 半徑，地球 = 1
  radius: number | null;
  // 沒有量過大小，由質量或模型推估
  isRadiusEstimated: boolean;
  // 質量，地球 = 1；只有大小與質量都有可靠的測量時才有
  mass: number | null;
  // 公轉週期（日）
  period: number | null;
  // 接收到的星光，地球 = 1；與恆星亮度、軌道大小明顯矛盾的視為沒有
  starlight: number | null;
  // 恆星的大略溫度（K），一位有效數字；starSize 是 null 時也沒有
  starTemperature: number | null;
  // 恆星在行星的天空中有多大，從地球看到的太陽 = 1
  starSize: number | null;
  year: number;
  method: DiscoveryMethod;
  // 有研究質疑它是不是行星
  isControversial: boolean;
}

/**
 * public/data/exoplanets.json：每個欄位是以逗號分隔的字串，由近到遠排列，沒有資料的留空。
 * 名稱以空格開頭時，恆星與前一顆相同；flags 是 ESTIMATED_FLAG 與 CONTROVERSIAL_FLAG 的和
 */
export interface ExoplanetFile {
  names: string;
  distances: string;
  radii: string;
  masses: string;
  periods: string;
  starlight: string;
  starTemperatures: string;
  starSizes: string;
  years: string;
  methods: string;
  flags: string;
}

export const ESTIMATED_FLAG = 1;
export const CONTROVERSIAL_FLAG = 2;

const METHOD_IDS = Object.keys(DISCOVERY_METHODS) as DiscoveryMethod[];

/** Kepler-186 f → kepler-186-f */
export function getExoplanetId(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Kepler-186 f → Kepler-186；少數名稱沒有字母，例如 TOI-6054.02 */
export function getStarName(name: string): string {
  const end = name.lastIndexOf(" ");
  return end < 0 ? name : name.slice(0, end);
}

function parseNumbers(column: string): (number | null)[] {
  return column.split(",").map((value) => (value === "" ? null : Number(value)));
}

export function parseExoplanets(file: ExoplanetFile): Exoplanet[] {
  const distances = parseNumbers(file.distances);
  const radii = parseNumbers(file.radii);
  const masses = parseNumbers(file.masses);
  const periods = parseNumbers(file.periods);
  const starlight = parseNumbers(file.starlight);
  const starTemperatures = parseNumbers(file.starTemperatures);
  const starSizes = parseNumbers(file.starSizes);
  const years = file.years.split(",");
  const methods = file.methods.split(",");
  const flags = file.flags.split(",");
  let star = "";

  return file.names.split(",").map((text, index) => {
    const name = text.startsWith(" ") ? star + text : text;
    star = getStarName(name);
    const flag = Number(flags[index]);
    return {
      id: getExoplanetId(name),
      name,
      distance: distances[index],
      radius: radii[index],
      isRadiusEstimated: (flag & ESTIMATED_FLAG) > 0,
      mass: masses[index],
      period: periods[index],
      starlight: starlight[index],
      starTemperature: starTemperatures[index],
      starSize: starSizes[index],
      year: Number(years[index]),
      method: METHOD_IDS[Number(methods[index])],
      isControversial: (flag & CONTROVERSIAL_FLAG) > 0,
    };
  });
}

const SIMILAR_RADIUS = [0.8, 1.25];
// 火星與金星接收到的星光
const SIMILAR_STARLIGHT = [0.43, 1.91];

/** 大小與星光接近地球：只看這兩項，而且大小要實際測量過、是不是行星沒有爭議 */
export function isSimilarToEarth(planet: Exoplanet): boolean {
  const { radius, starlight, isRadiusEstimated, isControversial } = planet;
  return (
    radius !== null &&
    starlight !== null &&
    !isRadiusEstimated &&
    !isControversial &&
    radius >= SIMILAR_RADIUS[0] &&
    radius <= SIMILAR_RADIUS[1] &&
    starlight >= SIMILAR_STARLIGHT[0] &&
    starlight <= SIMILAR_STARLIGHT[1]
  );
}
