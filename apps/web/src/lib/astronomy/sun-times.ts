import type { City } from "@/lib/cities";
import { roundToMinute } from "@/lib/format-time";
import { createOffsetReader } from "@/lib/utc-offset";

type Place = Pick<City, "latitude" | "longitude">;

/** 清晨或傍晚，太陽經過各個高度的時刻；毫秒，四捨五入到分。當天到不了那個高度時為 null */
export interface SunCrossings {
  // 太陽中心在地平線下 18、12、6 度：天文、航海與民用曙暮光
  astronomical: number | null;
  nautical: number | null;
  civil: number | null;
  // 地平線下 4 度：藍調時刻與黃金時刻的交界
  blue: number | null;
  // 太陽上緣碰到地平線：日出或日落。清單中的城市緯度都在 52 度以內，每天都有
  horizon: number;
  // 地平線上 6 度：黃金時刻與白天的交界
  golden: number | null;
}

export interface SunDay {
  // 當地日期，YYYY-MM-DD
  date: string;
  morning: SunCrossings;
  // 太陽過中天，一天裡最高的時刻
  noon: number;
  noonAltitude: number;
  evening: SunCrossings;
  // 日出與日落的方位（度，北起順時針）
  sunriseAzimuth: number;
  sunsetAzimuth: number;
  // 日出到日落的長度（毫秒），沒有取整，和前一天比較時才準
  daylight: number;
}

/** 一年裡的極值，以當時的時鐘比較；有日光節約時間的城市也以時鐘為準 */
export interface YearExtremes {
  earliestSunrise: SunDay;
  latestSunrise: SunDay;
  earliestSunset: SunDay;
  latestSunset: SunDay;
  shortestDay: SunDay;
  longestDay: SunDay;
}

const MINUTE = 60_000;
const DAY = 86_400_000;
const DEGREE = Math.PI / 180;
const J2000 = Date.UTC(2000, 0, 1, 12);
const DAYS_PER_CENTURY = 36_525;
// 地球時比世界時快的時間，取 2020 年代的值；1900 到 2100 年間最多使時刻差 0.4 秒
const DELTA_T_DAYS = 69 / 86_400;

const ALTITUDES = { astronomical: -18, nautical: -12, civil: -6, blue: -4, golden: 6 };
// 地平線附近的平均大氣折射，與太陽在 1 天文單位時的視半徑、視差（度）
const REFRACTION = 34 / 60;
const SUN_RADIUS = 959.63 / 3600;
const SUN_PARALLAX = 8.794 / 3600;

// 行星與月亮使地球偏離橢圓軌道的主要週期項，取自 VSOP87 的日心黃經：
// 振幅（1e-8 弳）、相位（弳）、頻率（弳／千年）
const PERTURBATIONS = [
  [3497, 2.7441, 5753.3849],
  [3418, 2.8289, 3.5231],
  [3136, 3.6277, 77713.7715],
  [2676, 4.4181, 7860.4194],
  [2343, 6.1352, 3930.2097],
  [1324, 0.7425, 11506.7698],
  [1273, 2.0371, 529.691],
  [1199, 1.1096, 1577.3435],
  [990, 5.233, 5884.927],
  [902, 2.045, 26.298],
  [857, 3.508, 398.149],
  [780, 1.179, 5223.694],
  [753, 2.533, 5507.553],
  [492, 4.205, 775.523],
];

const sin = (degrees: number) => Math.sin(degrees * DEGREE);
const cos = (degrees: number) => Math.cos(degrees * DEGREE);
/** 換算到 -180 至 180 度 */
const normalize = (degrees: number) => degrees - 360 * Math.round(degrees / 360);

/**
 * 太陽的赤緯、均時差（真太陽比平均太陽快的角度）與視半徑，單位都是度。
 * 公式為 Meeus《Astronomical Algorithms》第 25 章加上主要週期項與章動，算出的時刻與 Astronomy Engine 最多差約 1 秒
 */
function getSun(time: number) {
  const days = (time - J2000) / DAY;
  const centuries = (days + DELTA_T_DAYS) / DAYS_PER_CENTURY;
  const meanLongitude = 280.46646 + (36000.76983 + 0.0003032 * centuries) * centuries;
  const anomaly = 357.52911 + (35999.05029 - 0.0001537 * centuries) * centuries;
  const moonNode = 125.04 - 1934.136 * centuries;

  const center =
    (1.914602 - 0.004817 * centuries) * sin(anomaly) +
    (0.019993 - 0.000101 * centuries) * sin(2 * anomaly) +
    0.000289 * sin(3 * anomaly);
  let perturbation = 0;
  for (const [amplitude, phase, frequency] of PERTURBATIONS) {
    perturbation += amplitude * Math.cos(phase + (frequency * centuries) / 10);
  }
  const nutation = -0.00478 * sin(moonNode) - 0.00037 * sin(2 * meanLongitude);
  // 0.00569 度是光行差
  const longitude = meanLongitude + center + (perturbation * 1e-8) / DEGREE - 0.00569 + nutation;
  const obliquity = 23.439291 - 0.0130042 * centuries + 0.00256 * cos(moonNode);

  const rightAscension = Math.atan2(cos(obliquity) * sin(longitude), cos(longitude)) / DEGREE;
  const siderealTime = 280.46061837 + 0.98564736629 * days + nutation * cos(obliquity);
  const distance = 1.00014 - 0.01671 * cos(anomaly) - 0.00014 * cos(2 * anomaly);

  return {
    declination: Math.asin(sin(obliquity) * sin(longitude)) / DEGREE,
    equation: normalize(siderealTime - rightAscension),
    radius: SUN_RADIUS / distance,
  };
}

/** 太陽在某個時刻的仰角與方位角（度），不含大氣折射 */
export function getSunPosition(time: number, { latitude, longitude }: Place) {
  const { declination, equation } = getSun(time);
  const hourAngle = ((time % DAY) / DAY) * 360 - 180 + longitude + equation;
  const altitude =
    Math.asin(
      sin(latitude) * sin(declination) + cos(latitude) * cos(declination) * cos(hourAngle),
    ) / DEGREE;
  const azimuth =
    Math.atan2(
      -cos(declination) * sin(hourAngle),
      cos(latitude) * sin(declination) - sin(latitude) * cos(declination) * cos(hourAngle),
    ) / DEGREE;
  return { altitude, azimuth: (azimuth + 360) % 360 };
}

type SunState = ReturnType<typeof getSun>;

/** 整年反覆查詢時，每天世界時零時算一次，中間以三次內插，誤差不到 0.0001 度 */
function createSunReader(): (time: number) => SunState {
  const samples = new Map<number, SunState>();
  function getSample(day: number): SunState {
    const known = samples.get(day);
    if (known) return known;
    const sample = getSun(day * DAY);
    samples.set(day, sample);
    return sample;
  }

  return (time) => {
    const day = Math.floor(time / DAY);
    const x = time / DAY - day;
    const [a, b, c, d] = [
      getSample(day - 1),
      getSample(day),
      getSample(day + 1),
      getSample(day + 2),
    ];
    const wa = (-x * (x - 1) * (x - 2)) / 6;
    const wb = ((x + 1) * (x - 1) * (x - 2)) / 2;
    const wc = (-(x + 1) * x * (x - 2)) / 2;
    const wd = ((x + 1) * x * (x - 1)) / 6;
    return {
      declination:
        wa * a.declination + wb * b.declination + wc * c.declination + wd * d.declination,
      equation: wa * a.equation + wb * b.equation + wc * c.equation + wd * d.equation,
      radius: b.radius,
    };
  };
}

/** 解出某一天的各個時刻，沒有取整。day 是 1970 年起算的天數 */
function createDaySolver(day: number, { latitude, longitude }: Place, readSun = getSun) {
  // 平均太陽過中天的時刻；真太陽早或晚均時差對應的時間
  const meanNoon = (day + 0.5 - longitude / 360) * DAY;
  const toTime = (hourAngle: number, { equation }: SunState) =>
    meanNoon + ((hourAngle - equation) / 360) * DAY;
  const noon = toTime(0, readSun(meanNoon));
  const sinLatitude = sin(latitude);
  const cosLatitude = cos(latitude);

  /** 太陽在過中天之前（-1）或之後（1）到達某個仰角的時刻；沒有指定仰角時是日出或日落 */
  function solve(side: 1 | -1, altitude: number): number | null;
  function solve(side: 1 | -1): number;
  function solve(side: 1 | -1, altitude?: number): number | null {
    // 從午夜的太陽開始：到不到得了這個仰角，要看太陽最低的時候
    let sun = readSun(noon + (side * DAY) / 2);
    let time = noon;
    // 赤緯與均時差隨時刻改變，因此用算出的時刻反覆代入；第三次的變化已不到 0.1 秒
    for (let step = 0; step < 3; step++) {
      const target = (altitude ?? -REFRACTION - sun.radius) + SUN_PARALLAX;
      const sinDeclination = sin(sun.declination);
      const cosine =
        (sin(target) - sinLatitude * sinDeclination) /
        (cosLatitude * Math.sqrt(1 - sinDeclination ** 2));
      if (Math.abs(cosine) > 1) return null;
      time = toTime((side * Math.acos(cosine)) / DEGREE, sun);
      sun = readSun(time);
    }
    return time;
  }

  return { noon, solve };
}

/** 某個當地日期的日出日落、曙暮光、黃金時刻與藍調時刻 */
export function getSunDay(date: string, place: Place): SunDay {
  const { noon, solve } = createDaySolver(Date.parse(date) / DAY, place);
  const sunrise = solve(-1);
  const sunset = solve(1);
  const getSide = (side: 1 | -1): SunCrossings => {
    const solveLevel = (level: keyof typeof ALTITUDES) => {
      const time = solve(side, ALTITUDES[level]);
      return time === null ? null : roundToMinute(time);
    };
    return {
      astronomical: solveLevel("astronomical"),
      nautical: solveLevel("nautical"),
      civil: solveLevel("civil"),
      blue: solveLevel("blue"),
      horizon: roundToMinute(side === -1 ? sunrise : sunset),
      golden: solveLevel("golden"),
    };
  };

  return {
    date,
    morning: getSide(-1),
    noon: roundToMinute(noon),
    noonAltitude: getSunPosition(noon, place).altitude,
    evening: getSide(1),
    sunriseAzimuth: getSunPosition(sunrise, place).azimuth,
    sunsetAzimuth: getSunPosition(sunset, place).azimuth,
    daylight: sunset - sunrise,
  };
}

/** 整年的圖裡的一天；時刻是當地時鐘從零時起算的分鐘，跨過午夜時大於 1440，沒有取整 */
export interface YearDay {
  date: string;
  // 天色全黑結束與開始（地平線下 18 度）；整夜不會全黑時為 null
  darkEnd: number | null;
  sunrise: number;
  sunset: number;
  darkStart: number | null;
}

export interface SunYear {
  days: YearDay[];
  extremes: YearExtremes;
  // 這一年有沒有調整時鐘（日光節約時間）
  hasClockChange: boolean;
}

/** 一整年逐日的日出、日落與全黑，以及極值 */
export function getSunYear(year: number, place: Place & Pick<City, "timeZone">): SunYear {
  const first = Date.UTC(year, 0, 1) / DAY;
  const count = Date.UTC(year + 1, 0, 1) / DAY - first;
  const getOffset = createOffsetReader(place.timeZone);
  const readSun = createSunReader();
  const offsets = new Set<number>();

  const days = Array.from({ length: count }, (_, index): YearDay => {
    const day = first + index;
    const { solve } = createDaySolver(day, place, readSun);
    const toClock = (time: number) => {
      const offset = getOffset(time);
      offsets.add(offset);
      return (time + offset - day * DAY) / MINUTE;
    };
    const toClockOrNull = (time: number | null) => (time === null ? null : toClock(time));
    return {
      date: new Date(day * DAY).toISOString().slice(0, 10),
      darkEnd: toClockOrNull(solve(-1, ALTITUDES.astronomical)),
      sunrise: toClock(solve(-1)),
      sunset: toClock(solve(1)),
      darkStart: toClockOrNull(solve(1, ALTITUDES.astronomical)),
    };
  });
  // 連續好幾天的時刻取整後相同，要用沒有取整的時刻才找得到是哪一天
  const findDay = (getValue: (day: YearDay) => number, side: 1 | -1) => {
    const best = days.reduce((found, day) =>
      (getValue(day) - getValue(found)) * side > 0 ? day : found,
    );
    return getSunDay(best.date, place);
  };
  const getDaylight = ({ sunrise, sunset }: YearDay) => sunset - sunrise;

  return {
    days,
    hasClockChange: offsets.size > 1,
    extremes: {
      earliestSunrise: findDay(({ sunrise }) => sunrise, -1),
      latestSunrise: findDay(({ sunrise }) => sunrise, 1),
      earliestSunset: findDay(({ sunset }) => sunset, -1),
      latestSunset: findDay(({ sunset }) => sunset, 1),
      shortestDay: findDay(getDaylight, -1),
      longestDay: findDay(getDaylight, 1),
    },
  };
}

/**
 * 一年裡正午太陽最高與最低的日子，也就是影子最短與最長的日子。
 * 南北回歸線之間，太陽一年經過頭頂兩次，highest 有兩天；其他地方只有一天
 */
export function getNoonExtremes(year: number, place: Place) {
  const first = Date.UTC(year, 0, 1) / DAY;
  const count = Date.UTC(year + 1, 0, 1) / DAY - first;
  const readSun = createSunReader();
  // 正午的太陽離天頂幾度；在天頂的北邊時是負值
  const days = Array.from({ length: count }, (_, index) => {
    const { noon } = createDaySolver(first + index, place, readSun);
    return { day: first + index, distance: place.latitude - readSun(noon).declination };
  });
  const getNearer = (a: (typeof days)[number], b: (typeof days)[number]) =>
    Math.abs(b.distance) < Math.abs(a.distance) ? b : a;
  // 前後兩天在天頂的不同邊，較近的那一天就是經過頭頂的日子
  const overhead = days
    .slice(1)
    .flatMap((day, index) =>
      Math.sign(day.distance) === Math.sign(days[index].distance)
        ? []
        : [getNearer(days[index], day)],
    );
  const lowest = days.reduce((a, b) => (getNearer(a, b) === a ? b : a));
  const toSunDay = ({ day }: { day: number }) =>
    getSunDay(new Date(day * DAY).toISOString().slice(0, 10), place);

  return {
    highest: (overhead.length > 0 ? overhead : [days.reduce(getNearer)]).map(toSunDay),
    lowest: toSunDay(lowest),
  };
}

/** 影子長度是物體高度的幾倍；altitude 是太陽的仰角（度） */
export const getShadowRatio = (altitude: number) => 1 / Math.tan(altitude * DEGREE);
