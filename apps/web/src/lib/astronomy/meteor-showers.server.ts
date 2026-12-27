import { SearchSunLongitude } from "astronomy-engine";

import { METEOR_SHOWERS, type MeteorShower } from "@/lib/astronomy/meteor-showers";

const DAY = 86_400_000;
const TROPICAL_YEAR_DAYS = 365.2422;
const J2000 = Date.parse("2000-01-01T12:00:00Z");
// 黃經總歲差（度／儒略世紀）
const PRECESSION_PER_CENTURY = 1.396971;
// 1 月 1 日前後的太陽黃經
const NEW_YEAR_SOLAR_LONGITUDE = 280;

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

// 包含指定極大時刻的活動期間
export function getActivePeriod(shower: MeteorShower, peak: Date): { from: Date; to: Date } {
  const timeAt = (longitude: number) => {
    const degrees = longitude - shower.peakSolarLongitude;
    return searchSolarLongitude(
      longitude,
      peak.getTime() + (degrees / 360) * TROPICAL_YEAR_DAYS * DAY,
    );
  };
  return { from: timeAt(shower.activeFrom), to: timeAt(shower.activeTo) };
}

export function findShower(id: string): MeteorShower | null {
  return METEOR_SHOWERS.find((shower) => shower.id === id) ?? null;
}
