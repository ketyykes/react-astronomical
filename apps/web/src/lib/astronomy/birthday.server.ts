import {
  Body,
  Constellation,
  EquatorFromVector,
  GeoVector,
  Observer,
  SearchAltitude,
} from "astronomy-engine";

import { BIRTHDAY_STARS, type BirthdayStar } from "@/lib/astronomy/birthday-stars";
import { getLunarBirthday, type LunarBirthday } from "@/lib/astronomy/lunar-birthday";
import { getMoonState, type MoonState } from "@/lib/astronomy/moon.server";
import type { PlanetId } from "@/lib/astronomy/planets.server";
import {
  type ConstellationId,
  getSkyChartAt,
  type SkyChart,
} from "@/lib/astronomy/sky-chart.server";
import {
  ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE,
  DARK_SKY_SUN_ALTITUDE,
  getHorizontalPosition,
  getLatestNoon,
  getVisiblePlanets,
  type VisiblePlanet,
} from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getDaysBetween, getLocalDate } from "@/lib/format-time";
import { MARS_YEAR_DAYS } from "@/lib/mars-units";

export interface PlanetAge {
  id: PlanetId;
  // 公轉週期（地球日）
  orbitalPeriodDays: number;
  years: number;
  // 滿下一歲的日期，YYYY-MM-DD，一定晚於今天
  nextBirthday: string;
}

// 距離不大於年齡且最接近的恆星；年紀比最近的恆星還小時為 traveling，表示星光還沒走完。
// 只選在該城市看得到的恆星
export type BirthdayStarResult = BirthdayStar &
  (
    | {
        status: "arrived";
        // 今天看到的星光出發時的年齡與西元年
        ageAtDeparture: number;
        departureYear: number;
      }
    | {
        status: "traveling";
        // 出生時出發的星光還要幾年才會抵達
        yearsRemaining: number;
      }
  );

export interface BirthdaySky {
  // YYYY-MM-DD，城市當地
  date: string;
  // 當晚 9 點的星圖；當時天還沒暗時改為剛天黑的時刻，見 chart.time
  chart: SkyChart;
  // 整晚都沒有全暗（太陽不低於 -18 度），天空仍有微光
  isTwilightAllNight: boolean;
  // 星圖時刻的月相
  moon: MoonState;
  // 農曆日期、接下來的農曆生日，以及和國曆生日同一天的年份
  lunarBirthday: LunarBirthday;
  // 當晚天黑期間看得到的行星，依最佳時刻排列；不一定在星圖時刻就看得到
  planets: VisiblePlanet[];
  // 當天正午太陽實際所在的星座
  sunConstellation: ConstellationId;
  // 出生日與今天相差的天數，以城市當地日期計算
  daysSinceBirth: number;
  // 以 365.25 天為一年，與光年的定義一致；和用月日算的足歲在生日前後可能差一天
  ageYears: number;
  // 水星到海王星（不含地球），依離太陽的順序
  planetAges: PlanetAge[];
  star: BirthdayStarResult;
}

// 恆星週期（地球日），取自 NASA 各行星的資料頁，例如 https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html
const ORBITAL_PERIODS: { id: PlanetId; days: number }[] = [
  { id: "mercury", days: 87.969 },
  { id: "venus", days: 224.701 },
  { id: "mars", days: MARS_YEAR_DAYS },
  { id: "jupiter", days: 4332.589 },
  { id: "saturn", days: 10_755.699 },
  { id: "uranus", days: 30_685.4 },
  { id: "neptune", days: 60_189.018 },
];

// 光年以儒略年（365.25 天）定義
const JULIAN_YEAR_DAYS = 365.25;
const MIN_STAR_ALTITUDE = 10;

const DAY = 86_400_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

// 晚上 9 點；當時天還沒暗時改為剛天黑的時刻
function getChartTime(noon: Date, observer: Observer): Date {
  // 支援的城市自 1900 年起，時區都不在正午到晚上 9 點之間轉換
  const ninePm = new Date(noon.getTime() + 9 * HOUR);
  if (getHorizontalPosition(Body.Sun, ninePm, observer).altitude < DARK_SKY_SUN_ALTITUDE) {
    return ninePm;
  }
  // 清單內的城市全年都會降到該仰角，不會是 null
  const dark = SearchAltitude(Body.Sun, observer, -1, ninePm, 1, DARK_SKY_SUN_ALTITUDE)!;
  // 進位到整分，畫面顯示的時刻才會與星圖一致，且太陽確實低於該仰角
  return new Date(Math.ceil(dark.date.getTime() / MINUTE) * MINUTE);
}

/** 從地球看過去，太陽在這個時刻位於哪個星座 */
export function getSunConstellation(date: Date): ConstellationId {
  const { ra, dec } = EquatorFromVector(GeoVector(Body.Sun, date, true));
  // 太陽只會經過黃道上的 13 個星座，都在 ConstellationId 之內
  return Constellation(ra, dec).symbol.toLowerCase() as ConstellationId;
}

function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}

function getPlanetAges(date: string, daysSinceBirth: number): PlanetAge[] {
  return ORBITAL_PERIODS.map(({ id, days }) => {
    const years = daysSinceBirth / days;
    // 進位到整天，當天的 years 才會剛好滿歲
    const nextBirthday = addDays(date, Math.ceil((Math.floor(years) + 1) * days));
    return { id, orbitalPeriodDays: days, years, nextBirthday };
  });
}

function getBirthdayStar(ageYears: number, today: string, city: City): BirthdayStarResult {
  // 恆星中天時的仰角為 90 度減去緯度與赤緯的差
  const visibleStars = BIRTHDAY_STARS.filter(
    ({ declination }) => 90 - Math.abs(city.latitude - declination) >= MIN_STAR_ALTITUDE,
  );
  // 清單依距離排列
  const star = visibleStars
    .filter(({ distanceLightYears }) => distanceLightYears <= ageYears)
    .at(-1);

  if (!star) {
    const nearest = visibleStars[0];
    return {
      ...nearest,
      status: "traveling",
      yearsRemaining: nearest.distanceLightYears - ageYears,
    };
  }
  const departureDate = addDays(today, -star.distanceLightYears * JULIAN_YEAR_DAYS);
  return {
    ...star,
    status: "arrived",
    ageAtDeparture: ageYears - star.distanceLightYears,
    departureYear: Number(departureDate.slice(0, 4)),
  };
}

/** 生日頁與 API 需要的全部資料；date 需先通過 getBirthdayError() */
export function getBirthdaySky(date: string, city: City, now: Date): BirthdaySky {
  const observer = new Observer(city.latitude, city.longitude, 0);
  // 當天 23:00 UTC 在 UTC-11 至 UTC+12 的城市，最近一次已過的正午都屬於當天
  const noon = getLatestNoon(new Date(`${date}T23:00:00Z`), city);
  const chartTime = getChartTime(noon, observer);
  const today = getLocalDate(now, city.timeZone);
  const daysSinceBirth = getDaysBetween(date, today);
  const ageYears = daysSinceBirth / JULIAN_YEAR_DAYS;

  return {
    date,
    chart: getSkyChartAt(chartTime, city),
    isTwilightAllNight:
      SearchAltitude(Body.Sun, observer, -1, noon, 1, ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE) === null,
    moon: getMoonState(chartTime),
    lunarBirthday: getLunarBirthday(date, today),
    planets: getVisiblePlanets(noon, observer),
    sunConstellation: getSunConstellation(noon),
    daysSinceBirth,
    ageYears,
    planetAges: getPlanetAges(date, daysSinceBirth),
    star: getBirthdayStar(ageYears, today, city),
  };
}
