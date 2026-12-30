import {
  Body,
  Equator,
  Horizon,
  Illumination,
  Observer,
  RotateVector,
  Rotation_EQJ_HOR,
  SearchSunLongitude,
  Spherical,
  VectorFromSphere,
} from "astronomy-engine";

import { METEOR_SHOWERS, type MeteorShower } from "@/lib/astronomy/meteor-showers";
import {
  ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE,
  DARK_SKY_SUN_ALTITUDE,
  getHorizontalPosition,
  getLatestNoon,
} from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

// 最佳時段的月光影響；none 表示月亮在地平線下或只是細月
export type MoonInterference = "none" | "mild" | "severe";

/** 三種天空：市中心、郊外、高山暗空 */
export type Sky = "city" | "suburb" | "dark";

export interface ShowerSample {
  time: Date;
  // 理想暗空下每小時預估流星數（整數）
  rate: number;
  radiantAltitude: number;
  sunAltitude: number;
  moonAltitude: number;
}

export interface ShowerNight {
  peak: Date;
  // 觀測夜的起點（當地正午）
  nightStart: Date;
  // 日落到日出，每 30 分鐘一筆，對齊當地整點與半點
  samples: ShowerSample[];
  // 預估值整夜為 0 時為 null
  best: {
    from: Date;
    to: Date;
    // 預估值最高的時刻，以下的顆數與輻射點位置都取自這一刻
    time: Date;
    // 高山暗空的顆數，和 rates.dark 相同
    rate: number;
    rates: Record<Sky, number>;
    radiantAltitude: number;
    radiantAzimuth: number;
    interference: MoonInterference;
  } | null;
  // 沒有最佳時段時用來區分原因
  isRadiantNeverUp: boolean;
  moon: { illumination: number };
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const TROPICAL_YEAR_DAYS = 365.2422;
const J2000 = Date.parse("2000-01-01T12:00:00Z");
// 黃經總歲差（度／儒略世紀）
const PRECESSION_PER_CENTURY = 1.396971;
// 1 月 1 日前後的太陽黃經
const NEW_YEAR_SOLAR_LONGITUDE = 280;

export const SAMPLE_INTERVAL = HOUR / 2;
// 月亮移動較快，且站心座標受視差影響，每 2 小時計算一次才夠準確
const MOON_EQUATOR_INTERVAL = 2 * HOUR;
// 觀測夜最晚在極大後一天多結束，往前多找幾天才不會漏掉還看得到的那一次
const LOOKBACK = 3 * DAY;
// 日出日落時太陽中心的仰角（度），含大氣折射與太陽半徑
const SUNSET_SUN_ALTITUDE = -0.833;

// 太陽比全黑時每高出這個度數，極限星等損失的平方根增加 1：-12 度損失 1 等，-6 度損失 4 等
const TWILIGHT_DEGREES_PER_ROOT_MAGNITUDE = 6;
// 滿月高掛時損失的極限星等（6.5 降到約 3.8）
const FULL_MOON_MAGNITUDE_LOSS = 2.75;
// 月亮越接近滿月，亮度增加越快；1.5 次方使弦月約損失 1 等，細月幾乎沒有影響
const MOON_ILLUMINATION_EXPONENT = 1.5;
// 月光每多穿過一個大氣質量約減弱 0.15 等，因此月亮高掛時影響幾乎相同，接近地平線才明顯變小
const MOONLIGHT_EXTINCTION = 0.15;

// 光害損失的極限星等：市中心看得到約 4 等，郊外 5.5 等，高山暗空 6.5 等，依波特爾光害分級
const SKY_LOSS: Record<Sky, number> = { city: 2.5, suburb: 1, dark: 0 };

// 天空每亮 1 星等，極限星等約損失 0.55 等，所以損失 1 等時天空亮了 10 的 0.4 ÷ 0.55 次方倍
const BRIGHTNESS_PER_LOSS = 0.4 / 0.55;

// 預估值達到最高值的這個比例以上，就算在最佳時段內
const BEST_WINDOW_RATIO = 0.8;
// 月光造成的極限星等損失：低於 MILD 可忽略；弦月高掛約 1 等，達到 SEVERE 表示比弦月更亮
const MILD_MOONLIGHT_LOSS = 0.2;
const SEVERE_MOONLIGHT_LOSS = 1.2;

// 在估計時刻前後 5 天內，找出太陽到達指定 J2000 黃經的時刻
function searchSolarLongitude(longitude: number, estimate: number): Date {
  const centuries = (estimate - J2000) / (DAY * 36_525);
  // 函式庫使用當日春分點，需加上自 J2000 起的歲差
  const ofDate = (longitude + PRECESSION_PER_CENTURY * centuries) % 360;
  const found = SearchSunLongitude(ofDate, new Date(estimate - 5 * DAY), 10);
  if (!found) {
    throw new Error(`找不到太陽黃經 ${longitude} 度的時刻`);
  }
  return found.date;
}

// 該曆年（UTC）內的極大時刻
export function getPeakTime(shower: MeteorShower, year: number): Date {
  const degrees = (shower.peakSolarLongitude - NEW_YEAR_SOLAR_LONGITUDE + 360) % 360;
  const estimate = Date.UTC(year, 0, 1) + (degrees / 360) * TROPICAL_YEAR_DAYS * DAY;
  return searchSolarLongitude(shower.peakSolarLongitude, estimate);
}

export function getNextPeak(shower: MeteorShower, from: Date): Date {
  const year = from.getUTCFullYear();
  const peak = getPeakTime(shower, year);
  if (peak >= from) {
    return peak;
  }
  return getPeakTime(shower, year + 1);
}

export function getFollowingPeak(shower: MeteorShower, peak: Date): Date {
  return getNextPeak(shower, new Date(peak.getTime() + DAY));
}

export function findShower(id: string): MeteorShower | null {
  return METEOR_SHOWERS.find((shower) => shower.id === id) ?? null;
}

interface NightSample extends ShowerSample {
  exactRate: number;
  // 各種天空的顆數，取整數
  rates: Record<Sky, number>;
  radiantAzimuth: number;
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function getTwilightLoss(sunAltitude: number): number {
  const degrees = Math.max(0, sunAltitude - ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE);
  return (degrees / TWILIGHT_DEGREES_PER_ROOT_MAGNITUDE) ** 2;
}

function getMoonlightLoss(moonAltitude: number, illumination: number): number {
  if (moonAltitude <= 0) {
    return 0;
  }
  const airMass = 1 / Math.sin(toRadians(moonAltitude));
  const zenithLoss = FULL_MOON_MAGNITUDE_LOSS * illumination ** MOON_ILLUMINATION_EXPONENT;
  return Math.max(0, zenithLoss - MOONLIGHT_EXTINCTION * (airMass - 1));
}

/** 固定在天球上的一點（J2000，度）某個時刻的仰角與方位角（度），已換算歲差 */
export function getFixedPosition(
  { ra, dec }: { ra: number; dec: number },
  time: Date,
  { latitude, longitude }: Pick<Observer, "latitude" | "longitude">,
) {
  const { x, y, z } = RotateVector(
    Rotation_EQJ_HOR(time, new Observer(latitude, longitude, 0)),
    VectorFromSphere(new Spherical(dec, ra, 1), time),
  );
  // 地平座標的 x 朝北、y 朝西、z 朝天頂
  return {
    altitude: (Math.asin(z) * 180) / Math.PI,
    azimuth: ((Math.atan2(-y, x) * 180) / Math.PI + 360) % 360,
  };
}

// 兩種光一起照亮天空：先換算成天空的亮度相加，再換算回極限星等的損失
function addLosses(first: number, second: number): number {
  const brightness = 10 ** (BRIGHTNESS_PER_LOSS * first) + 10 ** (BRIGHTNESS_PER_LOSS * second) - 1;
  return Math.log10(brightness) / BRIGHTNESS_PER_LOSS;
}

// ZHR × sin(輻射點仰角) ÷ r^(6.5 − 極限星等) × 活動衰減。
// 6.5 是 ZHR 定義所用的理想暗空極限星等，因此指數就是天色造成的星等損失
function getExpectedRate(
  shower: MeteorShower,
  peak: Date,
  sample: Omit<ShowerSample, "rate">,
  moonIllumination: number,
  sky: Sky = "dark",
): number {
  if (sample.radiantAltitude <= 0 || sample.sunAltitude > DARK_SKY_SUN_ALTITUDE) {
    return 0;
  }
  // 暮光與月光只計較亮的一方，再加上光害
  const naturalLoss = Math.max(
    getTwilightLoss(sample.sunAltitude),
    getMoonlightLoss(sample.moonAltitude, moonIllumination),
  );
  const magnitudeLoss = addLosses(naturalLoss, SKY_LOSS[sky]);
  // 前後一天內以太陽平均速度換算黃經差即可，誤差約 3%
  const longitudeOffset =
    ((sample.time.getTime() - peak.getTime()) / DAY) * (360 / TROPICAL_YEAR_DAYS);
  const decayRate = longitudeOffset < 0 ? shower.riseRate : shower.fallRate;

  return (
    (shower.zhr *
      Math.sin(toRadians(sample.radiantAltitude)) *
      10 ** (-decayRate * Math.abs(longitudeOffset))) /
    shower.populationIndex ** magnitudeLoss
  );
}

// 與預估值共用同一個月光模型，避免標示與數字矛盾。
// 損失隨月亮仰角單調增加，因此以時段內月亮最高的一刻代表整個時段
function getMoonInterference(samples: ShowerSample[], illumination: number): MoonInterference {
  const highest = Math.max(...samples.map((sample) => sample.moonAltitude));
  const loss = getMoonlightLoss(highest, illumination);
  if (loss < MILD_MOONLIGHT_LOSS) {
    return "none";
  }
  if (loss < SEVERE_MOONLIGHT_LOSS) {
    return "mild";
  }
  return "severe";
}

// 赤道座標的計算最耗時，而太陽與月亮在天球上移動很慢，因此只每隔 interval 計算一次，
// 其餘時刻以線性內插取得，再換算仰角；與逐筆計算相差不到 0.05 度
function createAltitudeFinder(body: Body, start: Date, interval: number, observer: Observer) {
  const equators = new Map<number, { ra: number; dec: number }>();
  const getEquator = (index: number) => {
    let equator = equators.get(index);
    if (!equator) {
      const time = new Date(start.getTime() + index * interval);
      equator = Equator(body, time, observer, true, true);
      equators.set(index, equator);
    }
    return equator;
  };

  return (time: Date): number => {
    const position = (time.getTime() - start.getTime()) / interval;
    const index = Math.floor(position);
    const fraction = position - index;
    const from = getEquator(index);
    const to = getEquator(index + 1);
    // 赤經（小時）只會增加，變小代表越過 24 時回到 0 時
    const nextRa = to.ra < from.ra ? to.ra + 24 : to.ra;
    const ra = (from.ra + (nextRa - from.ra) * fraction) % 24;
    const dec = from.dec + (to.dec - from.dec) * fraction;
    return Horizon(time, observer, ra, dec).altitude;
  };
}

function sampleNight(
  shower: MeteorShower,
  peak: Date,
  nightStart: Date,
  observer: Observer,
): NightSample[] {
  // 照亮比例一夜只變化幾個百分點，取午夜的值即可
  const { phase_fraction: illumination } = Illumination(
    Body.Moon,
    new Date(nightStart.getTime() + DAY / 2),
  );
  const getSunAltitude = createAltitudeFinder(Body.Sun, nightStart, DAY, observer);
  const getMoonAltitude = createAltitudeFinder(
    Body.Moon,
    nightStart,
    MOON_EQUATOR_INTERVAL,
    observer,
  );
  const samples: NightSample[] = [];

  // 清單中的城市與 UTC 都相差整數小時，從正午起算即可對齊當地整點
  for (let offset = 0; offset < DAY; offset += SAMPLE_INTERVAL) {
    const time = new Date(nightStart.getTime() + offset);
    const sunAltitude = getSunAltitude(time);
    if (sunAltitude > SUNSET_SUN_ALTITUDE) {
      continue;
    }
    const radiant = getFixedPosition(shower.radiant, time, observer);
    const sample = {
      time,
      radiantAltitude: radiant.altitude,
      sunAltitude,
      moonAltitude: getMoonAltitude(time),
    };
    const getRate = (sky: Sky) => getExpectedRate(shower, peak, sample, illumination, sky);
    const exactRate = getRate("dark");
    samples.push({
      ...sample,
      rate: Math.round(exactRate),
      exactRate,
      rates: {
        city: Math.round(getRate("city")),
        suburb: Math.round(getRate("suburb")),
        dark: Math.round(exactRate),
      },
      radiantAzimuth: radiant.azimuth,
    });
  }
  return samples;
}

function getBestIndex(samples: NightSample[]): number {
  const rates = samples.map((sample) => sample.exactRate);
  return rates.indexOf(Math.max(...rates));
}

// 從最高值往前後延伸，取預估值相近的連續時段
function getBestWindow(
  samples: NightSample[],
  bestIndex: number,
  moonIllumination: number,
): ShowerNight["best"] {
  const best = samples[bestIndex];
  if (best.rate === 0) {
    return null;
  }
  const isGood = (sample: NightSample | undefined) =>
    sample !== undefined && sample.exactRate >= best.exactRate * BEST_WINDOW_RATIO;

  let first = bestIndex;
  let last = bestIndex;
  while (isGood(samples[first - 1])) {
    first -= 1;
  }
  while (isGood(samples[last + 1])) {
    last += 1;
  }
  // 只有一筆達標時併入較高的相鄰一筆，避免起訖相同
  if (first === last) {
    const previousRate = samples[first - 1]?.exactRate ?? -1;
    const nextRate = samples[last + 1]?.exactRate ?? -1;
    if (previousRate > nextRate) {
      first -= 1;
    } else {
      last += 1;
    }
  }
  return {
    from: samples[first].time,
    to: samples[last].time,
    time: best.time,
    rate: best.rate,
    rates: best.rates,
    radiantAltitude: best.radiantAltitude,
    radiantAzimuth: best.radiantAzimuth,
    interference: getMoonInterference(samples.slice(first, last + 1), moonIllumination),
  };
}

// 極大在夜間時就是當夜；在白天時則是前後兩夜
function getCandidateNights(peak: Date, city: City, observer: Observer): Date[] {
  const noon = getLatestNoon(peak, city);
  if (getHorizontalPosition(Body.Sun, peak, observer).altitude <= SUNSET_SUN_ALTITUDE) {
    return [noon];
  }
  const isAfternoon = peak.getTime() - noon.getTime() < DAY / 2;
  // 位移 12 或 36 小時落在相鄰日的午夜前後，不受日光節約時間轉換影響
  const adjacent = noon.getTime() + (isAfternoon ? -DAY / 2 : DAY * 1.5);
  return [noon, getLatestNoon(new Date(adjacent), city)];
}

// 從 nightStart（當地正午）開始的那一夜
function evaluateNight(shower: MeteorShower, peak: Date, nightStart: Date, observer: Observer) {
  const samples = sampleNight(shower, peak, nightStart, observer);
  const bestIndex = getBestIndex(samples);
  return { nightStart, samples, bestIndex, best: samples[bestIndex] };
}

// 離極大最近的觀測夜；有前後兩夜可選時，取最高預估值較高的一夜
export function getShowerNight(shower: MeteorShower, peak: Date, city: City): ShowerNight {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const [night] = getCandidateNights(peak, city, observer)
    .map((nightStart) => evaluateNight(shower, peak, nightStart, observer))
    .sort((a, b) => b.best.exactRate - a.best.exactRate);
  return toShowerNight(peak, night);
}

function toShowerNight(peak: Date, night: ReturnType<typeof evaluateNight>): ShowerNight {
  const { phase_fraction: illumination } = Illumination(Body.Moon, night.best.time);
  return {
    peak,
    nightStart: night.nightStart,
    samples: night.samples.map(({ time, rate, radiantAltitude, sunAltitude, moonAltitude }) => ({
      time,
      rate,
      radiantAltitude,
      sunAltitude,
      moonAltitude,
    })),
    best: getBestWindow(night.samples, night.bestIndex, illumination),
    isRadiantNeverUp: night.samples.every(({ radiantAltitude }) => radiantAltitude <= 0),
    moon: { illumination },
  };
}

/** 這一夜是否已經結束；最後一筆樣本再過半小時內就日出 */
export function isNightOver({ samples }: Pick<ShowerNight, "samples">, now: Date): boolean {
  return samples.at(-1)!.time.getTime() + SAMPLE_INTERVAL <= now.getTime();
}

/** 觀測夜尚未結束的那一次極大；extraNights 是結束後還要多保留幾晚 */
export function getUpcomingNight(
  shower: MeteorShower,
  now: Date,
  city: City,
  extraNights = 0,
): ShowerNight {
  const time = new Date(now.getTime() - extraNights * DAY);
  const peak = getNextPeak(shower, new Date(time.getTime() - LOOKBACK));
  const night = getShowerNight(shower, peak, city);
  if (!isNightOver(night, time)) {
    return night;
  }
  return getShowerNight(shower, getFollowingPeak(shower, peak), city);
}

/** 每場流星雨在該城市下一次的觀賞條件，依極大時間排序 */
export function getUpcomingNights(
  now: Date,
  city: City,
): (ShowerNight & { shower: MeteorShower })[] {
  return METEOR_SHOWERS.map((shower) => ({
    shower,
    ...getUpcomingNight(shower, now, city),
  })).sort((a, b) => a.peak.getTime() - b.peak.getTime());
}

/** 前後幾晚的比較；nightStart 是當地正午 */
export type NearbyNight = Pick<ShowerNight, "nightStart" | "best" | "moon"> & {
  // 這幾晚裡顆數最多的一晚；以未取整的值比較，只會有一晚
  isMost: boolean;
};

/** 最佳的那一夜與前後各 count 夜 */
export function getNearbyNights(
  shower: MeteorShower,
  { peak, nightStart }: Pick<ShowerNight, "peak" | "nightStart">,
  city: City,
  count: number,
): NearbyNight[] {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const nights = Array.from({ length: 2 * count + 1 }, (_, index) => {
    // 先移到午夜前後再找當地正午，不受日光節約時間影響
    const midnight = new Date(nightStart.getTime() + (index - count) * DAY + DAY / 2);
    const start = getLatestNoon(midnight, city);
    return evaluateNight(shower, peak, start, observer);
  });
  const highest = Math.max(...nights.map(({ best }) => best.exactRate));
  return nights.map((night) => {
    const { best, moon } = toShowerNight(peak, night);
    return {
      nightStart: night.nightStart,
      best,
      moon,
      isMost: best !== null && night.best.exactRate === highest,
    };
  });
}

/** 從 nightStart 開始的那一夜，活動期間內的流星雨與顆數，由多到少 */
export function getActiveShowers(
  nightStart: Date,
  city: City,
): { shower: MeteorShower; best: ShowerNight["best"]; moon: ShowerNight["moon"] }[] {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const monthDay = getLocalDate(nightStart, city.timeZone).slice(5);
  const year = nightStart.getUTCFullYear();

  return METEOR_SHOWERS.filter(({ activeFrom, activeTo }) =>
    // 象限儀座的活動期間跨年
    activeFrom <= activeTo
      ? activeFrom <= monthDay && monthDay <= activeTo
      : monthDay >= activeFrom || monthDay <= activeTo,
  )
    .map((shower) => {
      const [peak] = [year - 1, year, year + 1]
        .map((value) => getPeakTime(shower, value))
        .sort(
          (a, b) =>
            Math.abs(a.getTime() - nightStart.getTime()) -
            Math.abs(b.getTime() - nightStart.getTime()),
        );
      const night = evaluateNight(shower, peak, nightStart, observer);
      const { best, moon } = toShowerNight(peak, night);
      return { shower, best, moon, exactRate: night.best.exactRate };
    })
    .sort((a, b) => b.exactRate - a.exactRate)
    .map(({ shower, best, moon }) => ({ shower, best, moon }));
}
