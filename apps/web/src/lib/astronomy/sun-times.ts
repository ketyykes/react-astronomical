import { isSelectableDate } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { getLocalDate, roundToMinute } from "@/lib/format-time";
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

/** 一天的各個時刻，沒有取整。day 是 1970 年起算的天數 */
function solveDay(day: number, place: Place) {
  const { latitude, longitude } = place;
  // 平均太陽過中天的時刻；真太陽早或晚均時差對應的時間
  const meanNoon = (day + 0.5 - longitude / 360) * DAY;
  const toTime = (hourAngle: number, equation: number) =>
    meanNoon + ((hourAngle - equation) / 360) * DAY;

  /** 太陽在過中天之前（-1）或之後（1）到達某個仰角的時刻；赤緯與均時差隨時刻改變，因此反覆代入 */
  function solve(side: 1 | -1, getAltitude: (radius: number) => number): number | null {
    let time = toTime(side * 90, 0);
    for (let step = 0; step < 4; step++) {
      const { declination, equation, radius } = getSun(time);
      const altitude = getAltitude(radius) + SUN_PARALLAX;
      const cosine =
        (sin(altitude) - sin(latitude) * sin(declination)) / (cos(latitude) * cos(declination));
      if (Math.abs(cosine) > 1) return null;
      time = toTime((side * Math.acos(cosine)) / DEGREE, equation);
    }
    return time;
  }

  const getSide = (side: 1 | -1) => ({
    astronomical: solve(side, () => ALTITUDES.astronomical),
    nautical: solve(side, () => ALTITUDES.nautical),
    civil: solve(side, () => ALTITUDES.civil),
    blue: solve(side, () => ALTITUDES.blue),
    horizon: solve(side, (radius) => -REFRACTION - radius)!,
    golden: solve(side, () => ALTITUDES.golden),
  });

  return {
    morning: getSide(-1),
    noon: toTime(0, getSun(meanNoon).equation),
    evening: getSide(1),
  };
}

type SolvedDay = ReturnType<typeof solveDay>;

function toSunDay(day: number, { morning, noon, evening }: SolvedDay, place: Place): SunDay {
  const roundOrNull = (time: number | null) => (time === null ? null : roundToMinute(time));
  const roundSide = (crossings: SolvedDay["morning"]): SunCrossings => ({
    astronomical: roundOrNull(crossings.astronomical),
    nautical: roundOrNull(crossings.nautical),
    civil: roundOrNull(crossings.civil),
    blue: roundOrNull(crossings.blue),
    horizon: roundToMinute(crossings.horizon),
    golden: roundOrNull(crossings.golden),
  });
  return {
    date: new Date(day * DAY).toISOString().slice(0, 10),
    morning: roundSide(morning),
    noon: roundToMinute(noon),
    noonAltitude: getSunPosition(noon, place).altitude,
    evening: roundSide(evening),
    sunriseAzimuth: getSunPosition(morning.horizon, place).azimuth,
    sunsetAzimuth: getSunPosition(evening.horizon, place).azimuth,
    daylight: evening.horizon - morning.horizon,
  };
}

/** 某個當地日期的日出日落、曙暮光、黃金時刻與藍調時刻 */
export function getSunDay(date: string, place: Place): SunDay {
  const day = Date.parse(date) / DAY;
  return toSunDay(day, solveDay(day, place), place);
}

/** 一整年逐日的時刻與極值 */
export function getSunYear(
  year: number,
  place: Place & Pick<City, "timeZone">,
): { days: SunDay[]; extremes: YearExtremes } {
  const first = Date.UTC(year, 0, 1) / DAY;
  const count = Date.UTC(year + 1, 0, 1) / DAY - first;
  const getOffset = createOffsetReader(place.timeZone);
  const getClock = (time: number) => (time + getOffset(time)) % DAY;

  const days = Array.from({ length: count }, (_, index) => {
    const solved = solveDay(first + index, place);
    return {
      day: toSunDay(first + index, solved, place),
      // 連續好幾天的時刻取整後相同，要用沒有取整的時刻才找得到是哪一天
      sunrise: getClock(solved.morning.horizon),
      sunset: getClock(solved.evening.horizon),
      daylight: solved.evening.horizon - solved.morning.horizon,
    };
  });
  const findDay = (key: "sunrise" | "sunset" | "daylight", side: 1 | -1) =>
    days.reduce((best, item) => ((item[key] - best[key]) * side > 0 ? item : best)).day;

  return {
    days: days.map(({ day }) => day),
    extremes: {
      earliestSunrise: findDay("sunrise", -1),
      latestSunrise: findDay("sunrise", 1),
      earliestSunset: findDay("sunset", -1),
      latestSunset: findDay("sunset", 1),
      shortestDay: findDay("daylight", -1),
      longestDay: findDay("daylight", 1),
    },
  };
}

/** 網址的日期；缺少、不存在或超出範圍時是當地的今天 */
export function resolveSunDate(value: string | null, now: Date, timeZone: string): string {
  if (value !== null && isSelectableDate(value)) return value;
  return getLocalDate(now, timeZone);
}
