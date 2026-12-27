import { Body, Illumination, MoonPhase } from "astronomy-engine";

import { METEOR_SHOWERS, type MeteorShower } from "@/lib/astronomy/meteor-showers";
import {
  getNextPeak,
  getShowerNight,
  type ShowerNight,
  type ShowerSample,
} from "@/lib/astronomy/meteor-showers.server";
import { CITIES, type City, type CityId } from "@/lib/cities";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// 樣本每 30 分鐘一筆
const SAMPLE_INTERVAL = HOUR / 2;
// 觀賞夜最晚在極大後一天多結束，往前多找幾天才不會漏掉還看得到的那一次
const LOOKBACK = 3 * DAY;
const FORECAST_YEARS = 5;
const MAX_ELSEWHERE_CITIES = 4;

/** 當夜的一個整點 */
export interface ShowerHour {
  time: Date;
  rate: number;
  radiantAltitude: number;
  moonAltitude: number;
  // 在最佳觀賞時段內
  isBest: boolean;
}

export interface PeakForecast {
  peak: Date;
  illumination: number;
  // 月球與太陽的黃經差（度）
  phaseAngle: number;
}

// 觀賞夜尚未結束的那一次極大，與列表頁的規則一致
function getUpcomingNight(shower: MeteorShower, now: Date, city: City): ShowerNight {
  const peak = getNextPeak(shower, new Date(now.getTime() - LOOKBACK));
  const night = getShowerNight(shower, peak, city);
  if (night.samples.at(-1)!.time.getTime() + SAMPLE_INTERVAL > now.getTime()) {
    return night;
  }
  return getShowerNight(shower, getFollowingPeak(shower, peak), city);
}

function getFollowingPeak(shower: MeteorShower, peak: Date): Date {
  return getNextPeak(shower, new Date(peak.getTime() + DAY));
}

function getHours({ samples, nightStart, best }: ShowerNight): ShowerHour[] {
  return samples
    .filter(({ time }) => (time.getTime() - nightStart.getTime()) % HOUR === 0)
    .map(({ time, rate, radiantAltitude, moonAltitude }) => ({
      time,
      rate,
      radiantAltitude,
      moonAltitude,
      isBest: best !== null && best.from <= time && time <= best.to,
    }));
}

// 預估值最高的時刻；best 的輻射點位置就是取自這一刻
function getBestTime({ samples, best }: ShowerNight): Date | null {
  if (!best) {
    return null;
  }
  return samples.find(({ radiantAltitude }) => radiantAltitude === best.radiantAltitude)!.time;
}

// 月亮在地平線上的時段；每筆樣本代表前後各 15 分鐘
function getMoonlitPeriods(samples: ShowerSample[]): { from: Date; to: Date }[] {
  const periods: { from: Date; to: Date }[] = [];
  let isUp = false;
  for (const { time, moonAltitude } of samples) {
    const wasUp = isUp;
    isUp = moonAltitude > 0;
    if (!isUp) {
      continue;
    }
    const from = new Date(time.getTime() - SAMPLE_INTERVAL / 2);
    const to = new Date(time.getTime() + SAMPLE_INTERVAL / 2);
    if (wasUp) {
      periods.at(-1)!.to = to;
    } else {
      periods.push({ from, to });
    }
  }
  return periods;
}

// 這一次看得到的城市，預估顆數多的在前；每個時區只取一個，避免整串都是鄰近的城市
function getElsewhere(shower: MeteorShower, peak: Date): CityId[] {
  return CITIES.filter(
    (city, index) => CITIES.findIndex(({ timeZone }) => timeZone === city.timeZone) === index,
  )
    .map((city) => ({ id: city.id, rate: getShowerNight(shower, peak, city).best?.rate ?? 0 }))
    .filter(({ rate }) => rate > 0)
    .sort((a, b) => b.rate - a.rate)
    .slice(0, MAX_ELSEWHERE_CITIES)
    .map(({ id }) => id);
}

// 從這一次開始，接下來每年的極大時刻與當時的月相
function getForecasts(shower: MeteorShower, firstPeak: Date): PeakForecast[] {
  const peaks = [firstPeak];
  while (peaks.length < FORECAST_YEARS) {
    peaks.push(getFollowingPeak(shower, peaks.at(-1)!));
  }
  return peaks.map((peak) => ({
    peak,
    illumination: Illumination(Body.Moon, peak).phase_fraction,
    phaseAngle: MoonPhase(peak),
  }));
}

/** 專頁需要的全部資料，時刻與仰角以所選城市為準 */
export function getShowerDetails(shower: MeteorShower, now: Date, city: City) {
  const night = getUpcomingNight(shower, now, city);
  const { peak, best, moon, samples } = night;
  // 清單依一年中的極大先後排列，首尾相接
  const index = METEOR_SHOWERS.indexOf(shower);
  const count = METEOR_SHOWERS.length;

  return {
    shower,
    peak,
    best,
    moon,
    isRadiantNeverUp: samples.every(({ radiantAltitude }) => radiantAltitude <= 0),
    bestTime: getBestTime(night),
    hours: getHours(night),
    moonlit: getMoonlitPeriods(samples),
    elsewhere: best ? [] : getElsewhere(shower, peak),
    forecasts: getForecasts(shower, peak),
    previous: METEOR_SHOWERS[(index - 1 + count) % count].id,
    next: METEOR_SHOWERS[(index + 1) % count].id,
  };
}

export type ShowerDetails = ReturnType<typeof getShowerDetails>;
