// 八大行星的近似位置；純函式，前端可匯入（不可匯入 astronomy-engine）。
// 軌道根數來源：JPL「Approximate Positions of the Planets」（E. M. Standish）表 2a 與 2b，
// 適用西元前 3000 年至西元 3000 年，https://ssd.jpl.nasa.gov/planets/approx_pos.html
import { KM_PER_AU, SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";

// 依離太陽的順序
export const SOLAR_SYSTEM_PLANETS = [
  "mercury",
  "venus",
  "earth",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
] as const;

export type SolarSystemPlanetId = (typeof SOLAR_SYSTEM_PLANETS)[number];

// 日心、J2000 平黃道與平春分點座標
export interface HeliocentricPoint {
  // 度，0 至 360
  longitude: number;
  latitude: number;
  sunDistanceAu: number;
  // 投影在黃道面上的位置（AU）：x 軸指向春分點，從黃道北側看黃經為逆時針增加
  x: number;
  y: number;
}

export interface PlanetPosition extends HeliocentricPoint {
  id: SolarSystemPlanetId;
  // 地球本身為 0
  earthDistanceAu: number;
  // 光從行星到地球的時間
  lightTimeSeconds: number;
}

/** 網頁與公開 API 可以選的日期範圍 */
export const FIRST_DATE = "1900-01-01";
export const LAST_DATE = "2100-12-31";

/** 是不是範圍內真的存在的日期（YYYY-MM-DD） */
export function isSelectableDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < FIRST_DATE || date > LAST_DATE) {
    return false;
  }
  // 2 月 30 日可能被算成 3 月，換算回來不同就是不存在的日期
  const time = Date.parse(date);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === date;
}

type Vector3 = [number, number, number];

// 依序為半長軸（AU）、離心率、軌道傾角、平黃經、近日點黃經、升交點黃經（度）
type Elements = [number, number, number, number, number, number];

interface PlanetElements {
  // J2000.0 的數值
  epoch: Elements;
  // 每儒略世紀的變化
  rate: Elements;
  // 平近點角的修正項 b、c、s、f，只有木星、土星、天王星與海王星需要
  correction?: [number, number, number, number];
}

// 地球用的是地月質心，與地心最多差約 4,700 公里（0.002 度），可忽略
const ELEMENTS: Record<SolarSystemPlanetId, PlanetElements> = {
  mercury: {
    epoch: [0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819],
    rate: [0, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182],
  },
  venus: {
    epoch: [0.72332102, 0.00676399, 3.39777545, 181.9797085, 131.76755713, 76.67261496],
    rate: [-0.00000026, -0.00005107, 0.00043494, 58517.8156026, 0.05679648, -0.27274174],
  },
  earth: {
    epoch: [1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389],
    rate: [-0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.3179526, -0.24123856],
  },
  mars: {
    epoch: [1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984],
    rate: [0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431],
  },
  jupiter: {
    epoch: [5.20248019, 0.0485359, 1.29861416, 34.33479152, 14.27495244, 100.29282654],
    rate: [-0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619],
    correction: [-0.00012452, 0.0606406, -0.35635438, 38.35125],
  },
  saturn: {
    epoch: [9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702],
    rate: [-0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002],
    correction: [0.00025899, -0.13434469, 0.87320147, 38.35125],
  },
  uranus: {
    epoch: [19.18797948, 0.0468574, 0.77298127, 314.20276625, 172.43404441, 73.96250215],
    rate: [-0.00020455, -0.0000155, -0.00180155, 428.49512595, 0.09266985, 0.05739699],
    correction: [0.00058331, -0.97731848, 0.17689245, 7.67025],
  },
  neptune: {
    epoch: [30.06952752, 0.00895439, 1.7700552, 304.22289287, 46.68158724, 131.78635853],
    rate: [0.00006447, 0.00000818, 0.000224, 218.46515314, 0.01009938, -0.00606302],
    correction: [-0.00041348, 0.68346318, -0.10162547, 7.67025],
  },
};

const RAD = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12);
const CENTURY = 36_525 * 86_400_000;
// 離心率最大約 0.21，牛頓法疊代 4 次已遠小於 0.000001 度
const KEPLER_ITERATIONS = 4;
const ORBIT_POINTS = 120;

// 世界時與根數所用的力學時最多差幾分鐘，水星也只移動約 0.01 度，不另外換算
function getCenturies(date: Date): number {
  return (date.getTime() - J2000) / CENTURY;
}

function getElements(id: SolarSystemPlanetId, centuries: number): Elements {
  const { epoch, rate } = ELEMENTS[id];
  return epoch.map((value, i) => value + rate[i] * centuries) as Elements;
}

// 解克卜勒方程式 M = E - e sin E，回傳偏近點角（弧度）
function getEccentricAnomaly(id: SolarSystemPlanetId, elements: Elements, centuries: number) {
  const [, eccentricity, , meanLongitude, perihelion] = elements;
  const [b, c, s, f] = ELEMENTS[id].correction ?? [0, 0, 0, 0];
  const meanAnomaly =
    (meanLongitude -
      perihelion +
      b * centuries ** 2 +
      c * Math.cos(f * centuries * RAD) +
      s * Math.sin(f * centuries * RAD)) *
    RAD;

  let anomaly = meanAnomaly + eccentricity * Math.sin(meanAnomaly);
  for (let i = 0; i < KEPLER_ITERATIONS; i++) {
    anomaly -=
      (anomaly - eccentricity * Math.sin(anomaly) - meanAnomaly) /
      (1 - eccentricity * Math.cos(anomaly));
  }
  return anomaly;
}

// 軌道上偏近點角對應的黃道直角座標（AU）
function getVector(elements: Elements, anomaly: number): Vector3 {
  const [semiMajor, eccentricity, inclination, , perihelion, node] = elements;
  const orbitX = semiMajor * (Math.cos(anomaly) - eccentricity);
  const orbitY = semiMajor * Math.sqrt(1 - eccentricity ** 2) * Math.sin(anomaly);

  // 先在軌道面上轉到升交點方向，再依傾角與升交點黃經轉到黃道座標
  const argument = (perihelion - node) * RAD;
  const alongNode = orbitX * Math.cos(argument) - orbitY * Math.sin(argument);
  const acrossNode = orbitX * Math.sin(argument) + orbitY * Math.cos(argument);
  const flattened = acrossNode * Math.cos(inclination * RAD);

  return [
    alongNode * Math.cos(node * RAD) - flattened * Math.sin(node * RAD),
    alongNode * Math.sin(node * RAD) + flattened * Math.cos(node * RAD),
    acrossNode * Math.sin(inclination * RAD),
  ];
}

function toPoint([x, y, z]: Vector3): HeliocentricPoint {
  const sunDistanceAu = Math.hypot(x, y, z);
  return {
    longitude: (Math.atan2(y, x) / RAD + 360) % 360,
    latitude: Math.asin(z / sunDistanceAu) / RAD,
    sunDistanceAu,
    x,
    y,
  };
}

function getPlanetVector(id: SolarSystemPlanetId, centuries: number): Vector3 {
  const elements = getElements(id, centuries);
  return getVector(elements, getEccentricAnomaly(id, elements, centuries));
}

// 依離太陽的順序；距離是同一時刻的幾何距離，不含光行時間修正
export function getPlanetPositions(date: Date): PlanetPosition[] {
  const centuries = getCenturies(date);
  const earth = getPlanetVector("earth", centuries);

  return SOLAR_SYSTEM_PLANETS.map((id) => {
    const vector = getPlanetVector(id, centuries);
    const earthDistanceAu = Math.hypot(...vector.map((value, i) => value - earth[i]));
    return {
      id,
      ...toPoint(vector),
      earthDistanceAu,
      lightTimeSeconds: (earthDistanceAu * KM_PER_AU) / SPEED_OF_LIGHT_KM_S,
    };
  });
}

// 該時刻的橢圓軌道取樣點，沿行進方向排列；首尾不重複，畫圖時要自行封閉
export function getPlanetOrbit(id: SolarSystemPlanetId, date: Date): HeliocentricPoint[] {
  const elements = getElements(id, getCenturies(date));
  return Array.from({ length: ORBIT_POINTS }, (_, i) =>
    toPoint(getVector(elements, (i / ORBIT_POINTS) * 2 * Math.PI)),
  );
}

/** 離地球最近與最遠的行星 */
export function getExtremes(positions: PlanetPosition[]) {
  const others = positions
    .filter(({ id }) => id !== "earth")
    .sort((a, b) => a.earthDistanceAu - b.earthDistanceAu);
  return { nearest: others[0], farthest: others[others.length - 1] };
}
