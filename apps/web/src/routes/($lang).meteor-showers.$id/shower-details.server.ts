import { Body, Illumination, MoonPhase } from "astronomy-engine";

import { METEOR_SHOWERS, type MeteorShower } from "@/lib/astronomy/meteor-showers";
import {
  getFollowingPeak,
  getNearbyNights,
  getShowerNight,
  getUpcomingNight,
  isNightOver,
  type NearbyNight,
  SAMPLE_INTERVAL,
  type ShowerNight,
  type ShowerSample,
} from "@/lib/astronomy/meteor-showers.server";
import { CITIES, type City, type CityId } from "@/lib/cities";

import { getMeteorHour } from "./meteor-hour.server";
import { getRadiantSky } from "./radiant-sky.server";

const HOUR = 3_600_000;
const FORECAST_YEARS = 5;
const MAX_ELSEWHERE_CITIES = 4;
// 極大前後各列幾晚
const NEARBY_NIGHTS = 3;
// 別的晚上要多出這個比例，才值得在開頭提醒
const BETTER_RATIO = 1.2;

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

// 比極大那一夜明顯更多的一晚，通常是因為月光較弱；已經過去的不算
function getBetterNight(
  nights: NearbyNight[],
  best: ShowerNight["best"],
  now: Date,
): NearbyNight | null {
  const most = nights.find(({ isMost }) => isMost);
  const isBetter =
    best && most?.best && most.best.to > now && most.best.rate > best.rate * BETTER_RATIO;
  return isBetter ? most : null;
}

/** 專頁需要的全部資料，時刻與仰角以所選城市為準。極大過後，後幾晚結束前仍是這一次 */
export function getShowerDetails(shower: MeteorShower, now: Date, city: City) {
  const night = getUpcomingNight(shower, now, city, NEARBY_NIGHTS);
  const { peak, best, isRadiantNeverUp, moon, samples } = night;
  const isPast = isNightOver(night, now);
  // 整夜看不到時不必比較
  const nights = best ? getNearbyNights(shower, night, city, NEARBY_NIGHTS) : [];
  // 清單依一年中的極大先後排列，首尾相接
  const index = METEOR_SHOWERS.indexOf(shower);
  const count = METEOR_SHOWERS.length;

  return {
    shower,
    peak,
    best,
    moon,
    isRadiantNeverUp,
    sky: getRadiantSky(shower, best, city),
    hour: getMeteorHour(shower, best, city),
    hours: getHours(night),
    moonlit: getMoonlitPeriods(samples),
    // 極大那一夜已經過了
    isPast,
    nights,
    betterNight: getBetterNight(nights, best, now),
    elsewhere: best ? [] : getElsewhere(shower, peak),
    forecasts: getForecasts(shower, isPast ? getFollowingPeak(shower, peak) : peak),
    previous: METEOR_SHOWERS[(index - 1 + count) % count].id,
    next: METEOR_SHOWERS[(index + 1) % count].id,
  };
}

export type ShowerDetails = ReturnType<typeof getShowerDetails>;
