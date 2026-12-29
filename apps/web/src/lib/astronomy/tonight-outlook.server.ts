import {
  getDarkSky,
  getPlanetPosition,
  type HiddenPlanetNight,
  type PlanetNight,
  type VisiblePlanetNight,
} from "@/lib/astronomy/planets.server";
import {
  CLEAR_CLOUD_COVER,
  CLOUDY_CLOUD_COVER,
  getStargazingTonight,
  MIN_BREAK_MINUTES,
  type StargazingRating,
  type StargazingWindow,
} from "@/lib/astronomy/stargazing.server";
import { MIN_PLANET_ALTITUDE } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getCloudCover, type WeatherForecast } from "@/lib/weather.server";

/** 天色還不夠暗、天色夠暗，或天快亮了但還沒日出；夠暗是指太陽低於 -6 度 */
export type OutlookStage = "before" | "during" | "after";

/** 看得到、要看運氣，或多半看不到 */
export type OutlookVerdict = "clear" | "mixed" | "cloudy";

/** 首頁、行星與星座列表共用的結論，由雲量預報與造訪的時刻決定 */
export interface TonightOutlook {
  now: Date;
  stage: OutlookStage;
  // 天色夠暗之前依今晚的觀星判斷，之後依現在的雲量；預報不足或天快亮時為 null
  verdict: OutlookVerdict | null;
  // 現在這一小時的雲量（%），只有天色夠暗後才有
  cloud: number | null;
  // 還沒過去的天黑時段裡雲最少的一段
  window: StargazingWindow | null;
  // 天黑時段一直多雲時，雲量都在多少（%）以上
  minCloud: number | null;
  hasBriefBreak: boolean;
  sunrise: Date | null;
}

// up：在天上；later：還沒升得夠高；low：低於 10 度但還沒落下；set：已經落下
// bright：還在天上，但天色對需要全暗的行星來說已經太亮
export type PlanetState = "up" | "later" | "low" | "set" | "bright";

export interface PlanetTonight extends VisiblePlanetNight {
  // 雲最少的時段裡至少有半小時在天上
  isUpInWindow: boolean;
  // 天色夠暗時，目前的狀態與位置（度）
  current: { state: PlanetState; altitude: number; azimuth: number } | null;
  // 在天上、還沒過去的時段裡最低與最高的雲量（%）；預報沒有完整涵蓋時為 null
  clouds: { min: number; max: number } | null;
}

const HOUR = 3_600_000;
const MIN_OVERLAP = MIN_BREAK_MINUTES * 60_000;
// 大氣折射讓天體在幾何上略低於地平線時仍看得到，與升落時刻的定義一致
const SET_ALTITUDE = -0.567;

const RATING_VERDICTS: Record<StargazingRating, OutlookVerdict | null> = {
  good: "clear",
  mixed: "mixed",
  poor: "cloudy",
  unknown: null,
};

function getStage(now: Date, darkStart: Date | null, darkEnd: Date | null): OutlookStage {
  if (!darkStart || !darkEnd || now < darkStart) return "before";
  return now < darkEnd ? "during" : "after";
}

function getCloudVerdict(cloud: number | null): OutlookVerdict | null {
  if (cloud === null) return null;
  if (cloud < CLEAR_CLOUD_COVER) return "clear";
  return cloud < CLOUDY_CLOUD_COVER ? "mixed" : "cloudy";
}

/** 已經有 getPlanetNight() 的結果時傳入，不必重算天色 */
export function getTonightOutlook(
  now: Date,
  city: City,
  forecast: WeatherForecast | null,
  { darkStart, darkEnd, sunrise } = getDarkSky(now, city),
): TonightOutlook {
  const { rating, window, minCloud, hasBriefBreak } = getStargazingTonight(now, city, forecast);
  const stage = getStage(now, darkStart, darkEnd);
  const cloud = stage === "during" ? getCloudCover(forecast, now) : null;
  return {
    now,
    stage,
    verdict: stage === "before" ? RATING_VERDICTS[rating] : getCloudVerdict(cloud),
    cloud,
    window,
    minCloud: rating === "poor" ? minCloud : null,
    hasBriefBreak,
    sunrise,
  };
}

function getState({ start, end }: VisiblePlanetNight, altitude: number, now: Date): PlanetState {
  if (now < start) return "later";
  if (now < end) return "up";
  if (altitude >= MIN_PLANET_ALTITUDE) return "bright";
  return altitude > SET_ALTITUDE ? "low" : "set";
}

function getOverlap(a: { start: Date; end: Date }, b: { start: Date; end: Date }): number {
  return (
    Math.min(a.end.getTime(), b.end.getTime()) - Math.max(a.start.getTime(), b.start.getTime())
  );
}

function getCloudRange(start: Date, end: Date, forecast: WeatherForecast | null) {
  const clouds: number[] = [];
  for (let at = Math.floor(start.getTime() / HOUR) * HOUR; at < end.getTime(); at += HOUR) {
    const cloud = getCloudCover(forecast, new Date(at));
    if (cloud === null) return null;
    clouds.push(cloud);
  }
  return clouds.length > 0 ? { min: Math.min(...clouds), max: Math.max(...clouds) } : null;
}

/** 為 getPlanetNight() 的行星加上目前的狀態與雲量；看不到的行星不變 */
export function getPlanetsTonight(
  now: Date,
  city: City,
  planets: PlanetNight["planets"],
  { stage, window }: TonightOutlook,
  forecast: WeatherForecast | null,
): (PlanetTonight | HiddenPlanetNight)[] {
  return planets.map((planet) => {
    if (!planet.isVisible) return planet;

    const position = stage === "during" ? getPlanetPosition(planet.id, now, city) : null;
    return {
      ...planet,
      isUpInWindow:
        window !== null &&
        getOverlap(planet, window) >= Math.min(MIN_OVERLAP, getOverlap(window, window)),
      current: position && { state: getState(planet, position.altitude, now), ...position },
      clouds: getCloudRange(now > planet.start ? now : planet.start, planet.end, forecast),
    };
  });
}
