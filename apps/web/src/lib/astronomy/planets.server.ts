import {
  AngleFromSun,
  Body,
  Constellation,
  EquatorFromVector,
  GeoVector,
  Illumination,
  Observer,
  SearchAltitude,
  SearchRiseSet,
} from "astronomy-engine";

import {
  ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE,
  DARK_SKY_SUN_ALTITUDE,
  getBestPosition,
  getHorizontalPosition,
  getNightStart,
  MIN_PLANET_ALTITUDE,
  type NakedEyePlanet,
} from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";

export type PlanetId = NakedEyePlanet | "uranus" | "neptune";

// 最低需要的器材；依行星固定，不依當夜亮度判定
export type PlanetEquipment = "nakedEye" | "binoculars";

// 天黑期間對肉眼行星是太陽低於 -6 度，對天王星與海王星是全暗（太陽低於 -18 度）期間。
// 依下列順序判定：
// allNight：時段涵蓋天黑期間八成以上（衝的當晚，天剛黑時行星也還不到 10 度）
// midnight：天黑後才升到 10 度，天亮前又降到 10 度以下，且包含天黑中點
// evening、morning：時段中點在天黑中點之前或之後
export type PlanetPeriod = "evening" | "midnight" | "allNight" | "morning";

// 依下列順序判定，只取第一個符合的原因：
// nearSun：與太陽的角距太小，就算在太陽正上方，天黑時也升不到 10 度
// noDarkness：高緯度夏季整夜沒有全暗，只會發生在天王星與海王星
// belowHorizon：天黑期間都在地平線下（可能只在天色還亮時升到地平線上）
// tooLow：天黑期間曾在地平線上，但最高不到 10 度
export type HiddenReason = "nearSun" | "noDarkness" | "belowHorizon" | "tooLow";

export interface VisiblePlanetNight {
  id: PlanetId;
  equipment: PlanetEquipment;
  isVisible: true;
  start: Date;
  end: Date;
  period: PlanetPeriod;
  // 時段內仰角最高的時刻，以下的位置與亮度都取自這一刻
  bestTime: Date;
  altitude: number;
  azimuth: number;
  magnitude: number;
  // IAU 小寫三碼
  constellation: string;
}

export interface HiddenPlanetNight {
  id: PlanetId;
  equipment: PlanetEquipment;
  isVisible: false;
  reason: HiddenReason;
}

// 當夜沒有發生的時刻為 null
export interface PlanetNight {
  sunset: Date | null;
  // 太陽低於 -6 度的起訖，看得見肉眼行星的範圍
  darkStart: Date | null;
  darkEnd: Date | null;
  // 太陽低於 -18 度（全暗）的起訖
  duskEnd: Date | null;
  dawnStart: Date | null;
  sunrise: Date | null;
  // 由水星到海王星，依離太陽的順序
  planets: (VisiblePlanetNight | HiddenPlanetNight)[];
}

const DAY = 86_400_000;
const ALL_NIGHT_COVERAGE = 0.8;

interface PlanetConfig {
  id: PlanetId;
  body: Body;
  equipment: PlanetEquipment;
  // 太陽低於此仰角才算夠暗
  sunAltitude: number;
}

const NAKED_EYE = { equipment: "nakedEye", sunAltitude: DARK_SKY_SUN_ALTITUDE } as const;
const BINOCULARS = {
  equipment: "binoculars",
  sunAltitude: ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE,
} as const;

// 依離太陽的順序
const PLANET_CONFIGS: Record<PlanetId, PlanetConfig> = {
  mercury: { id: "mercury", body: Body.Mercury, ...NAKED_EYE },
  venus: { id: "venus", body: Body.Venus, ...NAKED_EYE },
  mars: { id: "mars", body: Body.Mars, ...NAKED_EYE },
  jupiter: { id: "jupiter", body: Body.Jupiter, ...NAKED_EYE },
  saturn: { id: "saturn", body: Body.Saturn, ...NAKED_EYE },
  uranus: { id: "uranus", body: Body.Uranus, ...BINOCULARS },
  neptune: { id: "neptune", body: Body.Neptune, ...BINOCULARS },
};

// 太陽低於指定仰角的期間
interface DarkPeriod {
  start: Date | null;
  end: Date | null;
}

function getDarkPeriod(nightStart: Date, observer: Observer, sunAltitude: number): DarkPeriod {
  const search = (direction: 1 | -1) =>
    SearchAltitude(Body.Sun, observer, direction, nightStart, 1, sunAltitude)?.date ?? null;
  return { start: search(-1), end: search(1) };
}

// 包含最佳時刻的那一段。黃昏與黎明各有一段時只取較高的一段；
// 仰角門檻為 10 度，支援的城市在 2026 至 2040 年間不會出現兩段
function getWindow(body: Body, bestTime: Date, darkStart: Date, darkEnd: Date, observer: Observer) {
  const searchCrossing = (direction: 1 | -1, limit: Date) => {
    const limitDays = (limit.getTime() - bestTime.getTime()) / DAY;
    return (
      SearchAltitude(body, observer, direction, bestTime, limitDays, MIN_PLANET_ALTITUDE)?.date ??
      limit
    );
  };
  return { start: searchCrossing(1, darkStart), end: searchCrossing(-1, darkEnd) };
}

function getPeriod(start: Date, end: Date, darkStart: Date, darkEnd: Date): PlanetPeriod {
  const windowLength = end.getTime() - start.getTime();
  const darkLength = darkEnd.getTime() - darkStart.getTime();
  if (windowLength >= darkLength * ALL_NIGHT_COVERAGE) {
    return "allNight";
  }
  const darkMiddle = (darkStart.getTime() + darkEnd.getTime()) / 2;
  const windowMiddle = (start.getTime() + end.getTime()) / 2;
  const hasDarkMiddle = start.getTime() <= darkMiddle && end.getTime() >= darkMiddle;
  if (hasDarkMiddle && start > darkStart && end < darkEnd) {
    return "midnight";
  }
  if (windowMiddle < darkMiddle) {
    return "evening";
  }
  return "morning";
}

function getPlanet(
  { id, body, equipment, sunAltitude }: PlanetConfig,
  dark: DarkPeriod,
  nightStart: Date,
  observer: Observer,
): VisiblePlanetNight | HiddenPlanetNight {
  const hide = (reason: HiddenReason): HiddenPlanetNight => ({
    id,
    equipment,
    isVisible: false,
    reason,
  });
  // 天黑時太陽低於 sunAltitude，角距小於兩個仰角的差距就不可能升到 10 度
  const isNearSun = (date: Date) => AngleFromSun(body, date) < MIN_PLANET_ALTITUDE - sunAltitude;

  if (!dark.start || !dark.end) {
    return hide(isNearSun(nightStart) ? "nearSun" : "noDarkness");
  }

  const best = getBestPosition(body, dark.start, dark.end, observer);
  if (best.altitude < MIN_PLANET_ALTITUDE) {
    if (isNearSun(best.bestTime)) {
      return hide("nearSun");
    }
    return hide(best.altitude < 0 ? "belowHorizon" : "tooLow");
  }

  const { start, end } = getWindow(body, best.bestTime, dark.start, dark.end, observer);
  const { ra, dec } = EquatorFromVector(GeoVector(body, best.bestTime, true));
  return {
    id,
    equipment,
    isVisible: true,
    start,
    end,
    period: getPeriod(start, end, dark.start, dark.end),
    ...best,
    magnitude: Illumination(body, best.bestTime).mag,
    constellation: Constellation(ra, dec).symbol.toLowerCase(),
  };
}

// 只算一顆行星的當夜，結果與 getPlanetNight() 中的同一顆相同
export function getSinglePlanetNight(
  id: PlanetId,
  now: Date,
  city: City,
): VisiblePlanetNight | HiddenPlanetNight {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const nightStart = getNightStart(now, city);
  const planet = PLANET_CONFIGS[id];
  const dark = getDarkPeriod(nightStart, observer, planet.sunAltitude);
  return getPlanet(planet, dark, nightStart, observer);
}

/** 某個時刻行星的仰角與方位角（度） */
export function getPlanetPosition(id: PlanetId, date: Date, city: City) {
  const observer = new Observer(city.latitude, city.longitude, 0);
  return getHorizontalPosition(PLANET_CONFIGS[id].body, date, observer);
}

/** 只算天色夠暗的起訖與日出，結果與 getPlanetNight() 相同 */
export function getDarkSky(
  now: Date,
  city: City,
): Pick<PlanetNight, "darkStart" | "darkEnd" | "sunrise"> {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const nightStart = getNightStart(now, city);
  const { start, end } = getDarkPeriod(nightStart, observer, DARK_SKY_SUN_ALTITUDE);
  const sunrise = SearchRiseSet(Body.Sun, observer, 1, nightStart, 1)?.date ?? null;
  return { darkStart: start, darkEnd: end, sunrise };
}

export function getPlanetNight(now: Date, city: City): PlanetNight {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const nightStart = getNightStart(now, city);
  const searchSun = (direction: 1 | -1) =>
    SearchRiseSet(Body.Sun, observer, direction, nightStart, 1)?.date ?? null;
  const dark = getDarkPeriod(nightStart, observer, DARK_SKY_SUN_ALTITUDE);
  const fullDark = getDarkPeriod(nightStart, observer, ASTRONOMICAL_TWILIGHT_SUN_ALTITUDE);

  return {
    sunset: searchSun(-1),
    darkStart: dark.start,
    darkEnd: dark.end,
    duskEnd: fullDark.start,
    dawnStart: fullDark.end,
    sunrise: searchSun(1),
    planets: Object.values(PLANET_CONFIGS).map((planet) => {
      const planetDark = planet.sunAltitude === DARK_SKY_SUN_ALTITUDE ? dark : fullDark;
      return getPlanet(planet, planetDark, nightStart, observer);
    }),
  };
}
