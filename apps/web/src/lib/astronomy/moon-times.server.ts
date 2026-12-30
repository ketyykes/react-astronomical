import type { City } from "@/lib/cities";
import { roundToMinute } from "@/lib/format-time";

type Place = Pick<City, "latitude" | "longitude">;

/** 一段時間裡的月出、過中天與月落；毫秒，四捨五入到分。沒有發生時為 null */
export interface MoonTimes {
  rise: number | null;
  transit: number | null;
  set: number | null;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const DEGREE = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12);
const DAYS_PER_CENTURY = 36_525;
// 地球時比世界時快的時間，取 2020 年代的值；1900 到 2100 年間最多使月出月落差幾秒
const DELTA_T = 69_000;
const EARTH_RADIUS_KM = 6378.14;
const AU_KM = 149_597_870.7;
// 地平線附近的平均大氣折射（度）
const REFRACTION = 34 / 60;
// 月球的視半徑約是地平視差的 0.2725 倍
const RADIUS_PER_PARALLAX = 0.2725;
// 月球走得慢，每 6 小時算一次位置，中間以內插補足，月出月落的誤差不到 0.1 秒
const STEP = 6 * HOUR;
// 清單中的城市緯度都在 52 度以內，月亮每次在地平線上或下至少 6 小時，不會在兩次檢查之間升起又落下
const SEARCH_STEP = 3 * HOUR;

// Meeus《Astronomical Algorithms》第 47 章的級數，和完整的理論差 10 角秒以內
// 每一列的前四欄是月球與太陽的平均距角、太陽平近點角、月球平近點角、月球與升交點的平均距角的倍數，
// 後兩欄是經度（百萬分之一度）與距離（公尺）的振幅
const LONGITUDE_TERMS = [
  [0, 0, 1, 0, 6288774, -20905355],
  [2, 0, -1, 0, 1274027, -3699111],
  [2, 0, 0, 0, 658314, -2955968],
  [0, 0, 2, 0, 213618, -569925],
  [0, 1, 0, 0, -185116, 48888],
  [0, 0, 0, 2, -114332, -3149],
  [2, 0, -2, 0, 58793, 246158],
  [2, -1, -1, 0, 57066, -152138],
  [2, 0, 1, 0, 53322, -170733],
  [2, -1, 0, 0, 45758, -204586],
  [0, 1, -1, 0, -40923, -129620],
  [1, 0, 0, 0, -34720, 108743],
  [0, 1, 1, 0, -30383, 104755],
  [2, 0, 0, -2, 15327, 10321],
  [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661],
  [4, 0, -1, 0, 10675, -34782],
  [0, 0, 3, 0, 10034, -23210],
  [4, 0, -2, 0, 8548, -21636],
  [2, 1, -1, 0, -7888, 24208],
  [2, 1, 0, 0, -6766, 30824],
  [1, 0, -1, 0, -5163, -8379],
  [1, 1, 0, 0, 4987, -16675],
  [2, -1, 1, 0, 4036, -12831],
  [2, 0, 2, 0, 3994, -10445],
  [4, 0, 0, 0, 3861, -11650],
  [2, 0, -3, 0, 3665, 14403],
  [0, 1, -2, 0, -2689, -7003],
  [2, 0, -1, 2, -2602, 0],
  [2, -1, -2, 0, 2390, 10056],
  [1, 0, 1, 0, -2348, 6322],
  [2, -2, 0, 0, 2236, -9884],
  [0, 1, 2, 0, -2120, 5751],
  [0, 2, 0, 0, -2069, 0],
  [2, -2, -1, 0, 2048, -4950],
  [2, 0, 1, -2, -1773, 4130],
  [2, 0, 0, 2, -1595, 0],
  [4, -1, -1, 0, 1215, -3958],
  [0, 0, 2, 2, -1110, 0],
  [3, 0, -1, 0, -892, 3258],
  [2, 1, 1, 0, -810, 2616],
  [4, -1, -2, 0, 759, -1897],
  [0, 2, -1, 0, -713, -2117],
  [2, 2, -1, 0, -700, 2354],
  [2, 1, -2, 0, 691, 0],
  [2, -1, 0, -2, 596, 0],
  [4, 0, 1, 0, 549, -1423],
  [0, 0, 4, 0, 537, -1117],
  [4, -1, 0, 0, 520, -1571],
  [1, 0, -2, 0, -487, -1739],
  [2, 1, 0, -2, -399, 0],
  [0, 0, 2, -2, -381, -4421],
  [1, 1, 1, 0, 351, 0],
  [3, 0, -2, 0, -340, 0],
  [4, 0, -3, 0, 330, 0],
  [2, -1, 2, 0, 327, 0],
  [0, 2, 1, 0, -323, 1165],
  [1, 1, -1, 0, 299, 0],
  [2, 0, 3, 0, 294, 0],
  [2, 0, -1, -2, 0, 8752],
];

// 前四欄同上，最後一欄是緯度（百萬分之一度）的振幅
const LATITUDE_TERMS = [
  [0, 0, 0, 1, 5128122],
  [0, 0, 1, 1, 280602],
  [0, 0, 1, -1, 277693],
  [2, 0, 0, -1, 173237],
  [2, 0, -1, 1, 55413],
  [2, 0, -1, -1, 46271],
  [2, 0, 0, 1, 32573],
  [0, 0, 2, 1, 17198],
  [2, 0, 1, -1, 9266],
  [0, 0, 2, -1, 8822],
  [2, -1, 0, -1, 8216],
  [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200],
  [2, 1, 0, -1, -3359],
  [2, -1, -1, 1, 2463],
  [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065],
  [0, 1, -1, -1, -1870],
  [4, 0, -1, -1, 1828],
  [0, 1, 0, 1, -1794],
  [0, 0, 0, 3, -1749],
  [0, 1, -1, 1, -1565],
  [1, 0, 0, 1, -1491],
  [0, 1, 1, 1, -1475],
  [0, 1, 1, -1, -1410],
  [0, 1, 0, -1, -1344],
  [1, 0, 0, -1, -1335],
  [0, 0, 3, 1, 1107],
  [4, 0, 0, -1, 1021],
  [4, 0, -1, 1, 833],
  [0, 0, 1, -3, 777],
  [4, 0, -2, 1, 671],
  [2, 0, 0, -3, 607],
  [2, 0, 2, -1, 596],
  [2, -1, 1, -1, 491],
  [2, 0, -2, 1, -451],
  [0, 0, 3, -1, 439],
  [2, 0, 2, 1, 422],
  [2, 0, -3, -1, 421],
  [2, 1, -1, 1, -366],
  [2, 1, 0, 1, -351],
  [4, 0, 0, 1, 331],
  [2, -1, 1, 1, 315],
  [2, -2, 0, -1, 302],
  [0, 0, 1, 3, -283],
  [2, 1, 1, -1, -229],
  [1, 1, 0, -1, 223],
  [1, 1, 0, 1, 223],
  [0, 1, -2, -1, -220],
  [2, 1, -1, -1, -220],
  [1, 0, 1, 1, -185],
  [2, -1, -2, -1, 181],
  [0, 1, 2, 1, -177],
  [4, 0, -2, -1, 176],
  [4, -1, -1, -1, 166],
  [1, 0, 1, -1, -164],
  [4, 0, 1, -1, 132],
  [1, 0, -1, -1, -119],
  [4, -1, 0, -1, 115],
  [2, -2, 0, 1, 107],
];

const sin = (degrees: number) => Math.sin(degrees * DEGREE);
const cos = (degrees: number) => Math.cos(degrees * DEGREE);

interface MoonPosition {
  // 赤經與赤緯（度）；赤經已扣除恆星時的章動，可以直接和平恆星時相減
  rightAscension: number;
  declination: number;
  distanceKm: number;
}

export interface MoonPhase {
  // 黃經比太陽多幾度，0 是新月、180 是滿月
  phaseAngle: number;
  // 月面被照亮的比例，0 至 1
  illumination: number;
  // 和地球中心的距離
  distanceKm: number;
}

// 從 2000 年起的儒略世紀數
const toCenturies = (time: number) => (time + DELTA_T - J2000) / DAY / DAYS_PER_CENTURY;

/** 從地心看，月球的黃經、黃緯（度，當日平春分點）與距離 */
function getEcliptic(T: number) {
  const meanLongitude = 218.3164477 + 481267.88123421 * T - 0.0015786 * T ** 2 + T ** 3 / 538841;
  const elongation = 297.8501921 + 445267.1114034 * T - 0.0018819 * T ** 2 + T ** 3 / 545868;
  const sunAnomaly = 357.5291092 + 35999.0502909 * T - 0.0001536 * T ** 2;
  const moonAnomaly = 134.9633964 + 477198.8675055 * T + 0.0087414 * T ** 2 + T ** 3 / 69699;
  const nodeDistance = 93.272095 + 483202.0175233 * T - 0.0036539 * T ** 2 - T ** 3 / 3526000;
  // 地球軌道的離心率正在變小，含有太陽近點角的項要跟著修正
  const eccentricity = 1 - 0.002516 * T - 0.0000074 * T ** 2;
  const getArgument = ([d, m, n, f]: number[]) =>
    d * elongation + m * sunAnomaly + n * moonAnomaly + f * nodeDistance;

  // 金星、木星與地球扁率的影響
  const venus = 119.75 + 131.849 * T;
  let longitude =
    3958 * sin(venus) + 1962 * sin(meanLongitude - nodeDistance) + 318 * sin(53.09 + 479264.29 * T);
  let latitude =
    -2235 * sin(meanLongitude) +
    382 * sin(313.45 + 481266.484 * T) +
    175 * (sin(venus - nodeDistance) + sin(venus + nodeDistance)) +
    127 * sin(meanLongitude - moonAnomaly) -
    115 * sin(meanLongitude + moonAnomaly);
  let distance = 0;
  for (const term of LONGITUDE_TERMS) {
    const argument = getArgument(term);
    const factor = eccentricity ** Math.abs(term[1]);
    longitude += term[4] * factor * sin(argument);
    distance += term[5] * factor * cos(argument);
  }
  for (const term of LATITUDE_TERMS) {
    latitude += term[4] * eccentricity ** Math.abs(term[1]) * sin(getArgument(term));
  }
  return {
    longitude: meanLongitude + longitude / 1e6,
    latitude: latitude / 1e6,
    distanceKm: 385_000.56 + distance / 1000,
  };
}

/** 月相、照亮比例與距離。太陽取低精度的位置，月相角和 Astronomy Engine 相差不到 0.03 度 */
export function getMoonPhase(time: number): MoonPhase {
  const T = toCenturies(time);
  const { longitude, latitude, distanceKm } = getEcliptic(T);
  const sunAnomaly = 357.52911 + 35999.05029 * T;
  const sunLongitude =
    280.46646 +
    36000.76983 * T +
    (1.914602 - 0.004817 * T) * sin(sunAnomaly) +
    0.019993 * sin(2 * sunAnomaly) -
    // 光行差
    0.00569;
  const sunDistanceKm = AU_KM * (1.00014 - 0.01671 * cos(sunAnomaly));

  const phaseAngle = longitude - sunLongitude;
  // 太陽與月球的夾角，再換算成從月球看太陽與地球的夾角
  const separation = Math.acos(cos(latitude) * cos(phaseAngle));
  const incidence = Math.atan2(
    sunDistanceKm * Math.sin(separation),
    distanceKm - sunDistanceKm * Math.cos(separation),
  );
  return {
    phaseAngle: ((phaseAngle % 360) + 360) % 360,
    illumination: (1 + Math.cos(incidence)) / 2,
    distanceKm,
  };
}

/** 從地心看的赤經、赤緯與距離 */
function getPosition(time: number): MoonPosition {
  const T = toCenturies(time);
  const { longitude, latitude, distanceKm } = getEcliptic(T);
  // 章動的主要項（度）
  const node = 125.04452 - 1934.136261 * T;
  const sunLongitude = 280.4665 + 36000.7698 * T;
  const nutation = (-17.2 * sin(node) - 1.32 * sin(2 * sunLongitude)) / 3600;
  const obliquity =
    23.4392911 - 0.0130042 * T + (9.2 * cos(node) + 0.57 * cos(2 * sunLongitude)) / 3600;

  const l = longitude + nutation;
  const y = sin(l) * cos(obliquity) - (sin(latitude) / cos(latitude)) * sin(obliquity);
  return {
    rightAscension: Math.atan2(y, cos(l)) / DEGREE - nutation * cos(obliquity),
    declination:
      Math.asin(sin(latitude) * cos(obliquity) + cos(latitude) * sin(obliquity) * sin(l)) / DEGREE,
    distanceKm,
  };
}

/** 格林威治平恆星時（度） */
function getSiderealTime(time: number): number {
  const days = (time - J2000) / DAY;
  return 280.46061837 + 360.98564736629 * days + 0.000387933 * (days / DAYS_PER_CENTURY) ** 2;
}

export type MoonTrack = (time: number) => MoonPosition;

/** from 到 to 之間的月球位置，由每 6 小時的位置以三次式內插；同一段時間可以給很多天共用 */
export function createMoonTrack(from: number, to: number): MoonTrack {
  const first = (Math.floor(from / STEP) - 1) * STEP;
  const count = Math.ceil((to - first) / STEP) + 3;
  const positions: MoonPosition[] = [];
  for (let index = 0; index < count; index++) {
    const position = getPosition(first + index * STEP);
    const previous = positions.at(-1);
    // 赤經要連續，內插才不會在 180 度的地方跳回去
    while (previous && position.rightAscension < previous.rightAscension) {
      position.rightAscension += 360;
    }
    positions.push(position);
  }

  return (time) => {
    const place = (time - first) / STEP;
    const start = Math.min(Math.max(Math.floor(place) - 1, 0), count - 4);
    const x = place - start;
    const weights = [
      ((1 - x) * (x - 2) * (x - 3)) / 6,
      (x * (x - 2) * (x - 3)) / 2,
      (x * (1 - x) * (x - 3)) / 2,
      (x * (x - 1) * (x - 2)) / 6,
    ];
    const interpolate = (key: keyof MoonPosition) =>
      weights.reduce((sum, weight, index) => sum + weight * positions[start + index][key], 0);
    return {
      rightAscension: interpolate("rightAscension"),
      declination: interpolate("declination"),
      distanceKm: interpolate("distanceKm"),
    };
  };
}

/** 某個時刻，月亮和當地地平線的關係 */
interface HorizonState {
  time: number;
  // 月面上緣離平坦的地平線多高（度），含大氣折射
  height: number;
  // 月面中心的仰角（度），不含大氣折射
  altitude: number;
  // 過中天前為負，之後為正
  side: number;
}

function getHorizonState(
  time: number,
  { latitude, longitude }: Place,
  track: MoonTrack,
): HorizonState {
  const { rightAscension, declination, distanceKm } = track(time);
  const hourAngle = getSiderealTime(time) + longitude - rightAscension;
  const altitude =
    Math.asin(
      sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle),
    ) / DEGREE;
  const parallax = Math.asin(EARTH_RADIUS_KM / distanceKm) / DEGREE;
  return {
    time,
    height: altitude - parallax * (1 - RADIUS_PER_PARALLAX) + REFRACTION,
    // 從地面看比從地心看低一點
    altitude: altitude - parallax * cos(altitude),
    side: sin(hourAngle),
  };
}

/** 月球中心的仰角（度），不含大氣折射 */
export function getMoonAltitude(time: number, place: Place, track: MoonTrack): number {
  return getHorizonState(time, place, track).altitude;
}

/** 月面上緣在不在地平線上；標準和月出月落相同 */
export function isMoonUp(time: number, place: Place, track: MoonTrack): boolean {
  return getHorizonState(time, place, track).height >= 0;
}

/** 從 start 到 end 之間第一次月出、過中天與月落，以月面上緣碰到平坦的地平線為準 */
export function getMoonTimes(
  start: number,
  end: number,
  place: Place,
  track: MoonTrack = createMoonTrack(start, end),
): MoonTimes {
  // 兩端異號時，中間變號的時刻。以直線估計、逐次縮小範圍（Illinois 法）；
  // 算到 1 毫秒，不同的搜尋範圍才會四捨五入到同一分鐘
  const solve = (from: HorizonState, to: HorizonState, key: "height" | "side"): number => {
    let [other, current] = [
      { time: from.time, value: from[key] },
      { time: to.time, value: to[key] },
    ];
    for (;;) {
      const time =
        current.time -
        (current.value * (current.time - other.time)) / (current.value - other.value);
      const value = getHorizonState(time, place, track)[key];
      if (Math.abs(time - current.time) < 1) return roundToMinute(time);
      // 變號的時刻在新的一點與目前這一點之間；不是的話，另一端的值減半，收斂才不會變慢
      if (value * current.value < 0) other = current;
      else other.value /= 2;
      current = { time, value };
    }
  };

  const times: MoonTimes = { rise: null, transit: null, set: null };
  let previous = getHorizonState(start, place, track);
  for (let from = start; from < end; from += SEARCH_STEP) {
    const next = getHorizonState(Math.min(from + SEARCH_STEP, end), place, track);
    if (previous.height < 0 && next.height >= 0) times.rise ??= solve(previous, next, "height");
    if (previous.height >= 0 && next.height < 0) times.set ??= solve(previous, next, "height");
    if (previous.side < 0 && next.side >= 0) times.transit ??= solve(previous, next, "side");
    previous = next;
  }
  return times;
}
