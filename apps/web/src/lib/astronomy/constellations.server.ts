import {
  type AstroTime,
  Body,
  MakeTime,
  Observer,
  RotateVector,
  Rotation_EQJ_EQD,
  SearchAltitude,
  SiderealTime,
  SphereFromVector,
  Spherical,
  VectorFromSphere,
} from "astronomy-engine";

// 由 scripts/generate-constellations.ts 產生，座標為 J2000 赤道座標（度）。
// 連線與邊界取自 d3-celestial，授權見 star-data.LICENSE；恆星取自 HYG 4.1 恆星目錄
// （https://github.com/astronexus/HYG-Database），經過挑選並換算單位，沿用 CC BY-SA 4.0
// （https://creativecommons.org/licenses/by-sa/4.0/）授權
import constellationData from "@/lib/astronomy/constellation-data.json";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import {
  getHorizontalPosition,
  getLatestNoon,
  getNightStart,
  toMinute,
} from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

export type ConstellationCreator =
  | "vopel"
  | "plancius"
  | "keyser-de-houtman"
  | "hevelius"
  | "lacaille";

// ptolemaic：托勒密 48 星座之一；argo：由托勒密的南船座拆成（船底、船尾、船帆座）；modern：近代新增
export type ConstellationOrigin =
  | { type: "ptolemaic" }
  | { type: "argo" | "modern"; creator: ConstellationCreator; year: number };

export interface ConstellationStar {
  id: string;
  // 希臘字母（可能帶上標數字）、佛氏編號或拉丁字母，例如 α²、38、p
  designation: string;
  // IAU 核准的專有名稱
  name: string | null;
  magnitude: number;
  // 太遠而測不準時為 null
  distanceLightYears: number | null;
  rightAscension: number;
  declination: number;
}

export interface Constellation {
  id: IauConstellationId;
  latinName: string;
  origin: ConstellationOrigin;
  areaSquareDegrees: number;
  // 包住連線的最小圓的圓心
  rightAscension: number;
  declination: number;
  // 由亮到暗
  stars: ConstellationStar[];
}

export interface ConstellationPosition {
  altitude: number;
  azimuth: number;
}

// 仰角與方向不含大氣折射。除了 bestMonths、bestMonth、nextMonth 與 tonight 在 partial 時
// 改以升得到 10 度的最亮恆星（visibleStarIds 的第一顆）計算，其餘都以星座中心計算
export interface ConstellationVisibility {
  id: IauConstellationId;
  // visible：中心升得到 10 度；partial：中心升不到，但有亮星升得到；hidden：都升不到
  status: "visible" | "partial" | "hidden";
  // 清單的亮星中升得到 10 度的，由亮到暗；hidden 時為空陣列
  visibleStarIds: string[];
  // 星座中心一年中能到達的最高位置；仰角為負表示永遠在地平線下，方位角只會是 0（北）或 180（南）
  culmination: ConstellationPosition;
  // 中心升得到 10 度的緯度範圍，南緯為負
  visibleLatitudes: { south: number; north: number };
  // 最低時仍高於 10 度，全年整夜都看得到
  isCircumpolar: boolean;
  // 晚上 9 點（天還沒暗時為剛天黑時）位在最高點前後兩小時內、且高於 10 度的月份（1–12），由早到晚，可能跨年；
  // hidden 時為空陣列
  bestMonths: number[];
  // 其中最接近最高點的月份
  bestMonth: number | null;
  // 本月之後的下一個適合月份
  nextMonth: number | null;
  // 今晚天黑期間的最高位置；不到 10 度時為 null
  tonight: ({ bestTime: Date } & ConstellationPosition) | null;
}

// 太陽低於此仰角（度）時，較暗的恆星也看得到，才認得出星座的形狀
const DARK_SUN_ALTITUDE = -12;
const MIN_ALTITUDE = 10;
// 離最高點的時間差（小時）
const BEST_HOUR_ANGLE = 2;

const HOUR = 3_600_000;
// 找圖形最適合看的時刻時，每次前進的時間
const PATTERN_STEP = HOUR / 12;
const SIDEREAL_HOURS_PER_HOUR = 1.002_737_91;
const DEGREE = Math.PI / 180;

type StarRecord = [
  id: string,
  designation: string,
  name: string | null,
  magnitude: number,
  distanceLightYears: number | null,
  rightAscension: number,
  declination: number,
];

export const CONSTELLATIONS: Constellation[] = constellationData.constellations.map(
  ({ id, latinName, origin, area, center, stars }) => ({
    id: id as IauConstellationId,
    latinName,
    origin: origin as ConstellationOrigin,
    areaSquareDegrees: area,
    rightAscension: center[0],
    declination: center[1],
    stars: (stars as StarRecord[]).map(
      ([
        starId,
        designation,
        name,
        magnitude,
        distanceLightYears,
        rightAscension,
        declination,
      ]) => ({
        id: starId,
        designation,
        name,
        magnitude,
        distanceLightYears,
        rightAscension,
        declination,
      }),
    ),
  }),
);

/** 依 IAU 小寫三碼取得星座；不存在時為 null */
export function getConstellation(id: string): Constellation | null {
  return CONSTELLATIONS.find((constellation) => constellation.id === id) ?? null;
}

// 當天的赤經（小時）與赤緯（度）
interface EquatorOfDate {
  ra: number;
  dec: number;
}

// 同一城市、同一時刻的共用資料；88 個星座只需計算一次
interface SkyContext {
  city: City;
  // 城市當地的月份（1–12）
  currentMonth: number;
  // 每個月 15 日晚上 9 點的地方恆星時（小時），天還沒暗時改為剛天黑時
  monthlySiderealTimes: number[];
  darkStart: Date;
  darkEnd: Date;
  // 天黑時的地方恆星時（小時）
  darkSiderealTime: number;
  // 由 J2000 座標換算
  toEquatorOfDate: (star: { rightAscension: number; declination: number }) => EquatorOfDate;
}

// 由 J2000 座標換算成 time 當天的座標
function createEquatorConverter(time: AstroTime): SkyContext["toEquatorOfDate"] {
  const rotation = Rotation_EQJ_EQD(time);
  return ({ rightAscension, declination }) => {
    const vector = VectorFromSphere(new Spherical(declination, rightAscension, 1), time);
    const { lon, lat } = SphereFromVector(RotateVector(rotation, vector));
    return { ra: lon / 15, dec: lat };
  };
}

function getLocalSiderealTime(date: Date, city: City): number {
  return SiderealTime(date) + city.longitude / 15;
}

function getEveningTime(year: number, month: number, city: City, observer: Observer): Date {
  // 15 日 23:00 UTC 在 UTC-11 至 UTC+12 的城市，最近一次已過的正午都屬於 15 日；
  // 支援的城市都不在正午到晚上 9 點之間轉換日光節約時間
  const noon = getLatestNoon(new Date(Date.UTC(year, month, 15, 23)), city);
  const ninePm = new Date(noon.getTime() + 9 * HOUR);
  if (getHorizontalPosition(Body.Sun, ninePm, observer).altitude < DARK_SUN_ALTITUDE) {
    return ninePm;
  }
  // 清單內的城市全年都會降到該仰角，不會是 null
  return SearchAltitude(Body.Sun, observer, -1, ninePm, 1, DARK_SUN_ALTITUDE)!.date;
}

// 同一次請求會用到好幾次，保留最近一次的結果
let latestContext: { key: string; context: SkyContext } | undefined;

function getSkyContext(now: Date, city: City): SkyContext {
  const key = `${now.getTime()} ${city.id}`;
  if (latestContext?.key !== key) {
    latestContext = { key, context: buildSkyContext(now, city) };
  }
  return latestContext.context;
}

function buildSkyContext(now: Date, city: City): SkyContext {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const nightStart = getNightStart(now, city);
  const [year, currentMonth] = getLocalDate(now, city.timeZone).split("-").map(Number);
  const searchDarkness = (direction: 1 | -1) =>
    // 清單內的城市全年都會降到該仰角，不會是 null
    SearchAltitude(Body.Sun, observer, direction, nightStart, 1, DARK_SUN_ALTITUDE)!;
  // 用取整後的時刻計算位置，最佳時刻才不會偏掉
  const darkStart = toMinute(searchDarkness(-1))!;

  return {
    city,
    currentMonth,
    monthlySiderealTimes: Array.from({ length: 12 }, (_, month) =>
      getLocalSiderealTime(getEveningTime(year, month, city, observer), city),
    ),
    darkStart,
    darkEnd: toMinute(searchDarkness(1))!,
    darkSiderealTime: getLocalSiderealTime(darkStart, city),
    toEquatorOfDate: createEquatorConverter(MakeTime(darkStart)),
  };
}

// 時角（小時），介於 -12 與 12 之間；0 為最高點，負值表示還沒到
function getHourAngle(siderealTime: number, ra: number): number {
  const hours = (((siderealTime - ra) % 24) + 24) % 24;
  return hours > 12 ? hours - 24 : hours;
}

function getPosition(hourAngle: number, dec: number, latitude: number): ConstellationPosition {
  const angle = hourAngle * 15 * DEGREE;
  const [sinDec, cosDec] = [Math.sin(dec * DEGREE), Math.cos(dec * DEGREE)];
  const [sinLat, cosLat] = [Math.sin(latitude * DEGREE), Math.cos(latitude * DEGREE)];
  const up = sinLat * sinDec + cosLat * cosDec * Math.cos(angle);
  const north = cosLat * sinDec - sinLat * cosDec * Math.cos(angle);
  const east = -cosDec * Math.sin(angle);
  return {
    altitude: Math.atan2(up, Math.hypot(north, east)) / DEGREE,
    azimuth: (Math.atan2(east, north) / DEGREE + 360) % 360,
  };
}

function getMaxAltitude(dec: number, latitude: number): number {
  return 90 - Math.abs(latitude - dec);
}

// 由早到晚排列；跨年時（例如 12 月到 2 月）從年底的月份開始
function getBestMonths({ ra, dec }: EquatorOfDate, { city, monthlySiderealTimes }: SkyContext) {
  const months = monthlySiderealTimes.map((siderealTime, index) => ({
    month: index + 1,
    hourAngle: getHourAngle(siderealTime, ra),
  }));
  const best = months.reduce((nearest, month) =>
    Math.abs(month.hourAngle) < Math.abs(nearest.hourAngle) ? month : nearest,
  );
  const suitable = months
    .filter(
      ({ month, hourAngle }) =>
        // 勉強升到 10 度的星，15 日晚上 9 點可能略低於 10 度，但同一個月總有幾天會到最高點
        month === best.month ||
        (Math.abs(hourAngle) <= BEST_HOUR_ANGLE &&
          getPosition(hourAngle, dec, city.latitude).altitude >= MIN_ALTITUDE),
    )
    // 同一時刻的星空逐月西移，時角會愈來愈大
    .sort((a, b) => a.hourAngle - b.hourAngle);
  return { bestMonths: suitable.map(({ month }) => month), bestMonth: best.month };
}

function getNextMonth(bestMonths: number[], currentMonth: number): number {
  // 當月排在最後，一整年後才輪到
  const getWait = (month: number) => (month - currentMonth + 11) % 12;
  return bestMonths.reduce((next, month) => (getWait(month) < getWait(next) ? month : next));
}

// 一段時間裡升得最高的時刻與位置；startSiderealTime 是起點的地方恆星時
function getBestPosition(
  { ra, dec }: EquatorOfDate,
  { start, end }: { start: Date; end: Date },
  startSiderealTime: number,
  city: City,
): { bestTime: Date } & ConstellationPosition {
  const getPositionAt = (hoursAfterStart: number) => ({
    bestTime: new Date(start.getTime() + hoursAfterStart * HOUR),
    ...getPosition(
      getHourAngle(startSiderealTime + hoursAfterStart * SIDEREAL_HOURS_PER_HOUR, ra),
      dec,
      city.latitude,
    ),
  });
  const length = (end.getTime() - start.getTime()) / HOUR;
  const hoursToTransit = ((ra - startSiderealTime + 48) % 24) / SIDEREAL_HOURS_PER_HOUR;

  // 最高點不在這段時間時，最佳時刻必為起點或終點
  const candidates = hoursToTransit <= length ? [hoursToTransit] : [0, length];
  const [best] = candidates.map(getPositionAt).sort((a, b) => b.altitude - a.altitude);
  return best;
}

function getTonightPosition(
  target: EquatorOfDate,
  { city, darkStart, darkEnd, darkSiderealTime }: SkyContext,
): ConstellationVisibility["tonight"] {
  const best = getBestPosition(target, { start: darkStart, end: darkEnd }, darkSiderealTime, city);
  return best.altitude >= MIN_ALTITUDE ? best : null;
}

function buildVisibility(
  constellation: Constellation,
  context: SkyContext,
): ConstellationVisibility {
  const { latitude } = context.city;
  const canRise = ({ dec }: EquatorOfDate) => getMaxAltitude(dec, latitude) >= MIN_ALTITUDE;
  const center = context.toEquatorOfDate(constellation);
  const { dec } = center;
  const visibleStars = constellation.stars
    .map((star) => ({ id: star.id, ...context.toEquatorOfDate(star) }))
    .filter(canRise);
  // 計算時間的對象：星座中心，升不到時改用看得到的最亮恆星；都升不到時沒有
  const target = canRise(center) ? center : visibleStars.at(0);
  // 從最高點往另一側轉半圈就是最低點
  const minAltitude = Math.abs(latitude + dec) - 90;
  const common = {
    id: constellation.id,
    visibleStarIds: visibleStars.map(({ id }) => id),
    culmination: { altitude: getMaxAltitude(dec, latitude), azimuth: dec > latitude ? 0 : 180 },
    visibleLatitudes: {
      south: Math.max(-90, dec - (90 - MIN_ALTITUDE)),
      north: Math.min(90, dec + (90 - MIN_ALTITUDE)),
    },
    isCircumpolar: minAltitude >= MIN_ALTITUDE,
  };

  if (!target) {
    return {
      ...common,
      status: "hidden",
      bestMonths: [],
      bestMonth: null,
      nextMonth: null,
      tonight: null,
    };
  }
  const { bestMonths, bestMonth } = getBestMonths(target, context);
  return {
    ...common,
    status: target === center ? "visible" : "partial",
    bestMonths,
    bestMonth,
    nextMonth: getNextMonth(bestMonths, context.currentMonth),
    tonight: getTonightPosition(target, context),
  };
}

/** 一段時間裡，星座中心或某顆星升得最高的時刻與當時的仰角、方位角；起訖相同時就是那一刻的位置 */
export function getHighestPosition(
  constellation: { rightAscension: number; declination: number },
  period: { start: Date; end: Date },
  city: City,
): { bestTime: Date } & ConstellationPosition {
  const target = createEquatorConverter(MakeTime(period.start))(constellation);
  return getBestPosition(target, period, getLocalSiderealTime(period.start, city), city);
}

interface SkyTarget {
  rightAscension: number;
  declination: number;
  // 由幾顆星組成的圖形，每一顆都升得到 10 度才算看得到
  parts?: { rightAscension: number; declination: number }[];
}

export type TargetVisibility = Pick<ConstellationVisibility, "nextMonth" | "tonight">;

/** 星座以外的目標今晚的最高位置，以及下一個適合的月份（以晚上 9 點為準）；看不到時是 null */
export function getTargetVisibilities(
  targets: SkyTarget[],
  now: Date,
  city: City,
): TargetVisibility[] {
  const context = getSkyContext(now, city);
  return targets.map(({ parts = [], ...target }) => {
    const center = context.toEquatorOfDate(target);
    if (parts.length > 0) {
      return getPatternVisibility(center, parts.map(context.toEquatorOfDate), context);
    }
    if (getMaxAltitude(center.dec, city.latitude) < MIN_ALTITUDE) {
      return { nextMonth: null, tonight: null };
    }
    const { bestMonths } = getBestMonths(center, context);
    return {
      nextMonth: getNextMonth(bestMonths, context.currentMonth),
      tonight: getTonightPosition(center, context),
    };
  });
}

/** 圖形的每一顆星都高於 10 度才算看得到；取最低的那顆星最高的時刻，位置是圖形中心的 */
function getPatternVisibility(
  center: EquatorOfDate,
  parts: EquatorOfDate[],
  context: SkyContext,
): TargetVisibility {
  const { city, currentMonth, monthlySiderealTimes, darkStart, darkEnd, darkSiderealTime } =
    context;
  const getLowest = (siderealTime: number) =>
    Math.min(
      ...parts.map(
        ({ ra, dec }) => getPosition(getHourAngle(siderealTime, ra), dec, city.latitude).altitude,
      ),
    );
  const completeMonths = monthlySiderealTimes.flatMap((siderealTime, index) =>
    getLowest(siderealTime) >= MIN_ALTITUDE ? [index + 1] : [],
  );
  // 優先挑圖形接近最高點的月份；那時不完整的話，只要每顆星都夠高就算
  const highMonths = getBestMonths(center, context).bestMonths.filter((month) =>
    completeMonths.includes(month),
  );
  const months = highMonths.length > 0 ? highMonths : completeMonths;
  const count = Math.floor((darkEnd.getTime() - darkStart.getTime()) / PATTERN_STEP);
  const [best] = Array.from({ length: count + 1 }, (_, index) => {
    const hours = (index * PATTERN_STEP) / HOUR;
    const siderealTime = darkSiderealTime + hours * SIDEREAL_HOURS_PER_HOUR;
    return { hours, siderealTime, lowest: getLowest(siderealTime) };
  }).sort((a, b) => b.lowest - a.lowest);

  return {
    nextMonth: months.length > 0 ? getNextMonth(months, currentMonth) : null,
    tonight:
      best.lowest >= MIN_ALTITUDE
        ? {
            bestTime: new Date(darkStart.getTime() + best.hours * HOUR),
            ...getPosition(getHourAngle(best.siderealTime, center.ra), center.dec, city.latitude),
          }
        : null,
  };
}

/** 單一星座在該城市的可見時間 */
export function getConstellationVisibility(
  constellation: Constellation,
  now: Date,
  city: City,
): ConstellationVisibility {
  return buildVisibility(constellation, getSkyContext(now, city));
}

/** 全部 88 個星座的可見時間，順序與 CONSTELLATIONS 相同 */
export function getConstellationVisibilities(now: Date, city: City): ConstellationVisibility[] {
  const context = getSkyContext(now, city);
  return CONSTELLATIONS.map((constellation) => buildVisibility(constellation, context));
}
