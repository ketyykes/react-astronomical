import type { MoonPhaseName } from "@/lib/astronomy/tonight.server";
import { getWallClock } from "@/lib/format-time";

/** 觀測地點；時區用來決定一晚從哪一刻的正午開始 */
export interface Place {
  latitude: number;
  longitude: number;
  timeZone: string;
}

/** 起訖時刻，毫秒 */
export interface Interval {
  start: number;
  end: number;
}

/**
 * 看不到的原因：low 該地永遠升不到 10 度；twilight 整晚不會全黑；
 * sun 和太陽的方向太接近，天全黑時不夠高；moon 被月光蓋過
 */
export type HiddenReason = "low" | "twilight" | "sun" | "moon";

export interface MilkyWayNight {
  // 這一晚開始時的當地日期，YYYY-MM-DD
  date: string;
  // 一晚是當地正午到隔天正午
  noon: number;
  nextNoon: number;
  // 太陽在地平線下與低於 18 度的時段；當晚沒有時為 null
  sunDown: Interval | null;
  dark: Interval | null;
  // 銀河中心在 10 度以上的時段，以及其中天全黑的部分
  coreUp: Interval[];
  darkCore: Interval[];
  // 三個條件都成立、至少連續 30 分鐘的時段
  windows: Interval[];
  // windows 的總長
  minutes: number;
  // 可看時段裡最高的時刻；被月光蓋過時是天全黑時最高的時刻。其他情形為 null
  best: { time: number; altitude: number; azimuth: number } | null;
  // 半夜時的月亮；phaseAngle 為 0 至 360 度，0 新月、180 滿月
  moon: { phaseAngle: number; phase: MoonPhaseName; illumination: number };
  // 有可看的時段時為 null
  reason: HiddenReason | null;
}

export const DARK_SUN_ALTITUDE = -18;
export const MIN_CORE_ALTITUDE = 10;
/** 月亮亮面小於這個比例時，在天上也不影響 */
export const MOON_LIMIT = 0.15;
export const MIN_MINUTES = 30;
/** 從今晚起 12 個月，「下一次」也只找到這裡 */
export const YEAR_NIGHTS = 366;
const NIGHTS_PER_MONTH = 3;

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MIN_WINDOW = MIN_MINUTES * MINUTE;
// 恆星每轉 360 度的時間
const SIDEREAL_DAY = DAY / 1.00273790935;
const J2000 = Date.UTC(2000, 0, 1, 12);
const DAYS_PER_YEAR = 365.25;
const DEGREE = Math.PI / 180;

const OBLIQUITY = 23.4393;
// 日出日落：太陽上緣碰到地平線，含大氣折射
const SUNSET_ALTITUDE = -0.833;
const REFRACTION = 34 / 60;
// 1 天文單位與地月平均距離的比例，計算亮面時用
const MOON_DISTANCE_AU = 0.00257;

// 人馬座 A* 的 J2000 赤經與赤緯，以及歲差每年的變化量（度）
const CORE = { rightAscension: 266.41683, declination: -29.00778 };
const PRECESSION = { m: 0.0128123, n: 0.0055675 };

const sin = (degrees: number) => Math.sin(degrees * DEGREE);
const cos = (degrees: number) => Math.cos(degrees * DEGREE);
const SIN_OBLIQUITY = sin(OBLIQUITY);
const COS_OBLIQUITY = cos(OBLIQUITY);
const getDays = (time: number) => (time - J2000) / DAY;
/** 換算到 -180 至 180 度 */
const normalize = (degrees: number) => degrees - 360 * Math.round(degrees / 360);

type Vector3 = [number, number, number];

/** 黃道座標轉為赤道座標的單位向量 */
function toEquatorial(longitude: number, latitude: number): Vector3 {
  const y = cos(latitude) * sin(longitude);
  const z = sin(latitude);
  return [
    cos(latitude) * cos(longitude),
    y * COS_OBLIQUITY - z * SIN_OBLIQUITY,
    y * SIN_OBLIQUITY + z * COS_OBLIQUITY,
  ];
}

/** 太陽的黃經（度），Astronomical Almanac 的低精度公式，誤差約 0.01 度 */
function getSunLongitude(time: number): number {
  const days = getDays(time);
  const anomaly = 357.528 + 0.9856003 * days;
  return 280.46 + 0.9856474 * days + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly);
}

/** 月亮的黃經、黃緯與視差（度），取 Meeus《Astronomical Algorithms》最大的幾項，誤差約 0.1 度 */
function getMoon(time: number) {
  const days = getDays(time);
  const d = 297.8502 + 12.19074912 * days;
  const m = 357.5291 + 0.98560028 * days;
  const n = 134.9634 + 13.06499295 * days;
  const f = 93.2721 + 13.22935024 * days;
  return {
    longitude:
      218.3164 +
      13.17639648 * days +
      6.2888 * sin(n) +
      1.274 * sin(2 * d - n) +
      0.6583 * sin(2 * d) +
      0.2136 * sin(2 * n) -
      0.1851 * sin(m) -
      0.1143 * sin(2 * f) +
      0.0588 * sin(2 * d - 2 * n) +
      0.0571 * sin(2 * d - m - n) +
      0.0533 * sin(2 * d + n) +
      0.0458 * sin(2 * d - m) -
      0.0409 * sin(m - n) -
      0.0347 * sin(d) -
      0.0304 * sin(m + n),
    latitude:
      5.1281 * sin(f) +
      0.2806 * sin(n + f) +
      0.2777 * sin(n - f) +
      0.1732 * sin(2 * d - f) +
      0.0554 * sin(2 * d - n + f) +
      0.0463 * sin(2 * d - n - f) +
      0.0326 * sin(2 * d + f),
    parallax: 0.9508 + 0.0518 * cos(n) + 0.0095 * cos(2 * d - n) + 0.0078 * cos(2 * d),
  };
}

function getSiderealTime(time: number, longitude: number): number {
  return 280.46062 + 360.98564737 * getDays(time) + longitude;
}

const PRINCIPAL_PHASES: MoonPhaseName[] = ["new", "firstQuarter", "full", "lastQuarter"];
const INTERMEDIATE_PHASES: MoonPhaseName[] = [
  "waxingCrescent",
  "waxingGibbous",
  "waningGibbous",
  "waningCrescent",
];

/** 朔望與上下弦前後 6 度內算朔望弦，與站上其他頁面相同。朔後十多小時已超過 6 度，但亮面不到 1%、還看不到月亮，也算新月 */
function getPhaseName(angle: number, illumination: number): MoonPhaseName {
  if (illumination < 0.01) return "new";
  const nearest = Math.round(angle / 90);
  if (Math.abs(angle - nearest * 90) <= 6) {
    return PRINCIPAL_PHASES[nearest % 4];
  }
  return INTERMEDIATE_PHASES[Math.floor(angle / 90)];
}

function getMoonPhase(time: number): MilkyWayNight["moon"] {
  const moon = getMoon(time);
  const difference = moon.longitude - getSunLongitude(time);
  const phaseAngle = ((difference % 360) + 360) % 360;
  const elongation = cos(moon.latitude) * cos(difference);
  const illumination =
    (1 +
      (MOON_DISTANCE_AU - elongation) /
        Math.sqrt(1 + MOON_DISTANCE_AU ** 2 - 2 * MOON_DISTANCE_AU * elongation)) /
    2;
  return { phaseAngle, phase: getPhaseName(phaseAngle, illumination), illumination };
}

// 相鄰兩次檢查時差的間隔。清單中的時區在這段時間內最多調整一次
const OFFSET_BLOCK = 32 * DAY;

/** 各時刻的時差（毫秒）。查詢時區很慢，因此只查每段的頭尾，不同時才二分找出調整的時刻 */
function createOffsetReader(timeZone: string) {
  const read = (time: number) => getWallClock(time, timeZone) - time;
  const edges = new Map<number, number>();
  const changes = new Map<number, number>();

  function readEdge(block: number): number {
    const known = edges.get(block);
    if (known !== undefined) return known;
    const offset = read(block * OFFSET_BLOCK);
    edges.set(block, offset);
    return offset;
  }

  function findChange(block: number, before: number): number {
    const known = changes.get(block);
    if (known !== undefined) return known;
    let low = block * OFFSET_BLOCK;
    let high = low + OFFSET_BLOCK;
    while (high - low > MINUTE) {
      const middle = Math.floor((low + high) / 2 / 1000) * 1000;
      if (read(middle) === before) low = middle;
      else high = middle;
    }
    changes.set(block, high);
    return high;
  }

  return (time: number): number => {
    const block = Math.floor(time / OFFSET_BLOCK);
    const before = readEdge(block);
    const after = readEdge(block + 1);
    if (before === after || time < findChange(block, before)) return before;
    return after;
  };
}

function intersect({ start, end }: Interval, other: Interval): Interval[] {
  const overlap = { start: Math.max(start, other.start), end: Math.min(end, other.end) };
  return overlap.start < overlap.end ? [overlap] : [];
}

const getLength = ({ start, end }: Interval) => end - start;
const isLongEnough = (interval: Interval) => getLength(interval) >= MIN_WINDOW;

/** 逐晚計算；同一個地點的時差與月亮位置會重複使用，因此整年共用一個 */
function createNightReader({ latitude, longitude, timeZone }: Place) {
  const getOffset = createOffsetReader(timeZone);
  const sinLatitude = sin(latitude);
  // 極點的餘弦會是極小的負數或零，避免除以零
  const cosLatitude = Math.max(cos(latitude), 1e-9);

  /** 赤緯的正弦為 sinDeclination 的天體在某個仰角時的時角（度）；一直在上方是 180，一直在下方是 0 */
  function getHourAngle(altitude: number, sinDeclination: number): number {
    const cosDeclination = Math.sqrt(1 - sinDeclination ** 2);
    const cosine = (sin(altitude) - sinLatitude * sinDeclination) / (cosLatitude * cosDeclination);
    return Math.acos(Math.min(Math.max(cosine, -1), 1)) / DEGREE;
  }

  function getNoon(day: number): number {
    const wallNoon = day * DAY + DAY / 2;
    return wallNoon - getOffset(wallNoon - getOffset(wallNoon));
  }

  /** 太陽低於某個仰角的時段，以太陽在正下方的時刻為中心往兩側找；sunLongitude 是當時的黃經 */
  function getSunBelow(altitude: number, lowest: number, sunLongitude: number): Interval | null {
    // 黃經每天約增加 0.9856 度，一晚之內當成等速
    const getHalf = (time: number) => {
      const sunNow = sunLongitude + (0.9856 * (time - lowest)) / DAY;
      return 180 - getHourAngle(altitude, SIN_OBLIQUITY * sin(sunNow));
    };
    const initial = getHalf(lowest);
    const search = (side: 1 | -1) => {
      let half = initial;
      // 赤緯在半夜前後略有不同，用該時刻的赤緯再算兩次
      for (let step = 0; step < 2; step++) {
        half = getHalf(lowest + (side * half * DAY) / 360);
      }
      return lowest + (side * half * DAY) / 360;
    };
    const interval = { start: search(-1), end: search(1) };
    return getLength(interval) > 0 ? interval : null;
  }

  // 每天世界時零時的月亮方向與視差，中間以三次內插，誤差不到 0.01 度
  const moonSamples = new Map<number, [...Vector3, number]>();
  function getMoonSample(day: number) {
    const known = moonSamples.get(day);
    if (known) return known;
    const moon = getMoon(day * DAY);
    const sample: [...Vector3, number] = [
      ...toEquatorial(moon.longitude, moon.latitude),
      moon.parallax,
    ];
    moonSamples.set(day, sample);
    return sample;
  }

  /** 月亮上緣高於地平線多少（正弦值），含視差與大氣折射；負值為已落下 */
  function getMoonHeight(time: number): number {
    const day = Math.floor(time / DAY);
    const x = time / DAY - day;
    const weights = [
      (-x * (x - 1) * (x - 2)) / 6,
      ((x + 1) * (x - 1) * (x - 2)) / 2,
      (-(x + 1) * x * (x - 2)) / 2,
      ((x + 1) * x * (x - 1)) / 6,
    ];
    const [a, b, c, d] = [-1, 0, 1, 2].map((offset) => getMoonSample(day + offset));
    const read = (axis: number) =>
      weights[0] * a[axis] + weights[1] * b[axis] + weights[2] * c[axis] + weights[3] * d[axis];
    const sidereal = getSiderealTime(time, longitude);
    const height =
      cosLatitude * (cos(sidereal) * read(0) + sin(sidereal) * read(1)) + sinLatitude * read(2);
    // 視差使月亮看起來較低；月面半徑是視差的 0.2725 倍
    return height - sin(0.7275 * read(3) - REFRACTION);
  }

  /** 時段裡月亮在地平線下的部分 */
  function getMoonless({ start, end }: Interval): Interval[] {
    const intervals: Interval[] = [];
    let time = start;
    let height = getMoonHeight(start);
    let from = height < 0 ? start : null;
    while (time < end) {
      const next = Math.min(time + HOUR, end);
      const nextHeight = getMoonHeight(next);
      if (height < 0 !== nextHeight < 0) {
        const crossing = findCrossing(time, next, height < 0);
        if (from === null) {
          from = crossing;
        } else {
          intervals.push({ start: from, end: crossing });
          from = null;
        }
      }
      time = next;
      height = nextHeight;
    }
    if (from !== null) intervals.push({ start: from, end });
    return intervals;
  }

  function findCrossing(from: number, to: number, isBelowFirst: boolean): number {
    let low = from;
    let high = to;
    while (high - low > MINUTE / 4) {
      const middle = (low + high) / 2;
      if (getMoonHeight(middle) < 0 === isBelowFirst) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }

  // day 是 1970 年起算的天數，整年逐晚計算時不必反覆解析日期
  return (day: number): MilkyWayNight => {
    const noon = getNoon(day);
    const nextNoon = getNoon(day + 1);
    const middle = (noon + nextNoon) / 2;
    const whole = { start: noon, end: nextNoon };

    const sunLongitude = getSunLongitude(middle);
    const sunRightAscension =
      Math.atan2(COS_OBLIQUITY * sin(sunLongitude), cos(sunLongitude)) / DEGREE;
    const sidereal = getSiderealTime(middle, longitude);
    const lowest = middle - (normalize(sidereal - sunRightAscension - 180) * DAY) / 360;
    const dark = getSunBelow(DARK_SUN_ALTITUDE, lowest, sunLongitude);

    const years = getDays(middle) / DAYS_PER_YEAR;
    const { rightAscension, declination } = CORE;
    const coreRightAscension =
      rightAscension +
      years *
        (PRECESSION.m + (PRECESSION.n * sin(rightAscension) * sin(declination)) / cos(declination));
    const sinDeclination = sin(declination + years * PRECESSION.n * cos(rightAscension));
    const cosDeclination = Math.sqrt(1 - sinDeclination ** 2);
    const half = (getHourAngle(MIN_CORE_ALTITUDE, sinDeclination) * SIDEREAL_DAY) / 360;
    const transit = middle - (normalize(sidereal - coreRightAscension) * SIDEREAL_DAY) / 360;
    const coreUp =
      half === 0
        ? []
        : [-1, 0, 1].flatMap((turn) => {
            const center = transit + turn * SIDEREAL_DAY;
            return intersect({ start: center - half, end: center + half }, whole);
          });

    /** 時段裡銀河中心最高的時刻與位置 */
    function getBest(intervals: Interval[]) {
      if (intervals.length === 0) return null;
      const getPosition = (time: number) => {
        const hourAngle = getSiderealTime(time, longitude) - coreRightAscension;
        const height = sinLatitude * sinDeclination + cosLatitude * cosDeclination * cos(hourAngle);
        const azimuth =
          Math.atan2(
            -cosDeclination * sin(hourAngle),
            sinDeclination * cosLatitude - cosDeclination * sinLatitude * cos(hourAngle),
          ) / DEGREE;
        return { time, altitude: Math.asin(height) / DEGREE, azimuth: (azimuth + 360) % 360 };
      };
      return intervals
        .flatMap(({ start, end }) => {
          const transits = [-1, 0, 1].map((turn) => transit + turn * SIDEREAL_DAY);
          return [start, end, ...transits.filter((time) => time > start && time < end)];
        })
        .map(getPosition)
        .reduce((best, position) => (position.altitude > best.altitude ? position : best));
    }

    const moon = getMoonPhase(middle);
    const darkCore = dark ? coreUp.flatMap((interval) => intersect(interval, dark)) : [];
    const windows = darkCore
      .flatMap((interval) => (moon.illumination < MOON_LIMIT ? [interval] : getMoonless(interval)))
      .filter(isLongEnough);

    let reason: HiddenReason | null = null;
    if (windows.length === 0) {
      if (coreUp.length === 0) reason = "low";
      else if (!dark || !isLongEnough(dark)) reason = "twilight";
      else if (!darkCore.some(isLongEnough)) reason = "sun";
      else reason = "moon";
    }

    return {
      date: toDate(day),
      noon,
      nextNoon,
      sunDown: getSunBelow(SUNSET_ALTITUDE, lowest, sunLongitude),
      dark,
      coreUp,
      darkCore,
      windows,
      minutes: Math.round(windows.reduce((sum, window) => sum + getLength(window), 0) / MINUTE),
      best: reason === "moon" ? getBest(darkCore) : getBest(windows),
      moon,
      reason,
    };
  };
}

const toDay = (date: string) => Date.parse(date) / DAY;
const toDate = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

/** YYYY-MM-DD 加減天數 */
export function addDays(date: string, days: number): string {
  return toDate(toDay(date) + days);
}

/** 日出前還算前一晚，日出後就是即將到來的這一晚 */
export function getTonightDate(now: Date, place: Place): string {
  const wallClock = new Date(getWallClock(now.getTime(), place.timeZone));
  const today = wallClock.toISOString().slice(0, 10);
  const yesterday = addDays(today, -1);
  if (wallClock.getUTCHours() >= 12) return today;
  const { sunDown } = getMilkyWayNight(yesterday, place);
  return sunDown && now.getTime() < sunDown.end ? yesterday : today;
}

export function getMilkyWayNight(date: string, place: Place): MilkyWayNight {
  return createNightReader(place)(toDay(date));
}

export function getMilkyWayNights(first: string, count: number, place: Place): MilkyWayNight[] {
  const readNight = createNightReader(place);
  return Array.from({ length: count }, (_, index) => readNight(toDay(first) + index));
}

/** 從某一晚起，第一個看得到的夜晚；12 個月內都沒有時為 null */
export function findNextNight(first: string, place: Place): MilkyWayNight | null {
  const readNight = createNightReader(place);
  for (let index = 0; index < YEAR_NIGHTS; index++) {
    const night = readNight(toDay(first) + index);
    if (night.windows.length > 0) return night;
    // 高度只和緯度有關，之後也不會夠高
    if (night.reason === "low") return null;
  }
  return null;
}

export interface MonthBest {
  // YYYY-MM
  month: string;
  // 可以看最久的幾晚，依日期排列；沒有時附上這個月最常見的原因
  nights: MilkyWayNight[];
  reason: HiddenReason | null;
}

export function getBestNights(nights: MilkyWayNight[]): MonthBest[] {
  const months = new Map<string, MilkyWayNight[]>();
  for (const night of nights) {
    const month = night.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), night]);
  }

  return [...months].map(([month, items]) => {
    const best = items
      .filter(({ minutes }) => minutes > 0)
      .sort((a, b) => b.minutes - a.minutes)
      .slice(0, NIGHTS_PER_MONTH)
      .sort((a, b) => a.noon - b.noon);
    return { month, nights: best, reason: best.length > 0 ? null : getMainReason(items) };
  });
}

function getMainReason(nights: MilkyWayNight[]): HiddenReason {
  const counts = { low: 0, twilight: 0, sun: 0, moon: 0 };
  for (const { reason } of nights) {
    if (reason) counts[reason] += 1;
  }
  return (Object.keys(counts) as HiddenReason[]).reduce((main, reason) =>
    counts[reason] > counts[main] ? reason : main,
  );
}
