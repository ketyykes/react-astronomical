import { getSunDay, getSunPosition, type SunDay } from "@/lib/astronomy/sun-times";
import { addDays } from "@/lib/calendar-date";
import { getLocalDate, roundToMinute } from "@/lib/format-time";

import horizonData from "./horizon-data.json";
import { TAIWAN_TIME_ZONE } from "./spot-format";
import {
  HORIZON_COUNT,
  HORIZON_START,
  HORIZON_STEP,
  type LandmarkId,
  LANDMARKS,
  SUN_SPOTS,
  type SunSpotId,
  type SunSpotKind,
} from "./sun-spots";

const MINUTE = 60_000;
const DEGREE = Math.PI / 180;
// 太陽的視半徑（度），一年裡的變化只影響 1 秒
const SUN_RADIUS = 0.2666;
// 玉山頂比平地早 11 分鐘看到太陽，日月潭的冬天要晚一小時；在這個範圍裡找（分鐘）
const EARLIEST = 15;
const LATEST = 120;
const SEARCH_STEP = 2;
// 離太陽出現的方位這麼近，才說在那座山旁邊（度）
const NEARBY = 2.5;

export interface Spot {
  id: SunSpotId;
  kind: SunSpotKind;
  latitude: number;
  longitude: number;
  // 公尺
  elevation: number;
  // 天際線上標示的山與它的方位（度），愈前面愈優先
  landmarks: { id: LandmarkId; azimuth: number }[];
}

export interface Sighting {
  // 當地日期，YYYY-MM-DD
  date: string;
  // 第一眼（日出）或最後一眼（日落）看到太陽的時刻，四捨五入到分
  time: number;
  // 那時太陽的方位，與那個方位的天際線仰角（度）
  azimuth: number;
  altitude: number;
  // 就在旁邊的山
  landmark: LandmarkId | null;
  // 地平線平坦、站在海平面高度時的日出或日落
  flatTime: number;
  // 那一天的曙暮光
  day: SunDay;
}

/** 由一點看另一點的方位（度，北起順時針） */
function getBearing(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): number {
  const [start, end] = [from.latitude * DEGREE, to.latitude * DEGREE];
  const difference = (to.longitude - from.longitude) * DEGREE;
  const y = Math.sin(difference) * Math.cos(end);
  const x =
    Math.cos(start) * Math.sin(end) - Math.sin(start) * Math.cos(end) * Math.cos(difference);
  return (Math.atan2(y, x) / DEGREE + 360) % 360;
}

export const SPOTS: Spot[] = SUN_SPOTS.map((spot) => ({
  id: spot.id,
  kind: spot.kind,
  latitude: spot.latitude,
  longitude: spot.longitude,
  elevation: horizonData[spot.id].elevation,
  landmarks: ("landmarks" in spot ? spot.landmarks : []).map((id) => ({
    id,
    azimuth: getBearing(spot, LANDMARKS[id]),
  })),
}));

export function getSpot(id: string): Spot | null {
  return SPOTS.find((spot) => spot.id === id) ?? null;
}

/** 某個方位的天際線仰角（度），已計入地球曲率與大氣折射 */
export function getSkylineAltitude({ id, kind }: Spot, azimuth: number): number {
  const { altitudes } = horizonData[id];
  const position = (azimuth - HORIZON_START[kind]) / HORIZON_STEP;
  const index = Math.min(Math.max(Math.floor(position), 0), HORIZON_COUNT - 2);
  const part = Math.min(Math.max(position - index, 0), 1);
  return (altitudes[index] * (1 - part) + altitudes[index + 1] * part) / 100;
}

/** 太陽看起來的仰角與方位（度）；低空的光線會彎曲，看起來比實際高，用 Sæmundsson 的公式 */
export function getApparentSun(time: number, spot: Spot) {
  const { altitude, azimuth } = getSunPosition(time, spot);
  const refraction = 1.02 / Math.tan((altitude + 10.3 / (altitude + 5.11)) * DEGREE) / 60;
  return { altitude: altitude + refraction, azimuth };
}

/** 某一天站在那裡，第一眼或最後一眼看到太陽的時刻 */
export function getSighting(spot: Spot, date: string): Sighting {
  const day = getSunDay(date, spot);
  const flatTime = spot.kind === "sunrise" ? day.morning.horizon : day.evening.horizon;
  // 由太陽還在天際線下的時候，往它升起的方向找；日落是倒著找
  const direction = spot.kind === "sunrise" ? 1 : -1;
  const toTime = (minutes: number) => flatTime + direction * minutes * MINUTE;
  const isVisible = (minutes: number) => {
    const { altitude, azimuth } = getApparentSun(toTime(minutes), spot);
    return altitude + SUN_RADIUS >= getSkylineAltitude(spot, azimuth);
  };

  let visible = -EARLIEST;
  while (visible < LATEST && !isVisible(visible)) visible += SEARCH_STEP;
  let hidden = visible - SEARCH_STEP;
  while (visible - hidden > 0.01) {
    const middle = (visible + hidden) / 2;
    if (isVisible(middle)) visible = middle;
    else hidden = middle;
  }

  const { azimuth } = getApparentSun(toTime(visible), spot);
  const landmark = spot.landmarks.find((item) => Math.abs(item.azimuth - azimuth) <= NEARBY);
  return {
    date,
    time: roundToMinute(toTime(visible)),
    azimuth,
    altitude: getSkylineAltitude(spot, azimuth),
    landmark: landmark?.id ?? null,
    flatTime,
    day,
  };
}

/** 這些地點下一次看得到日出或日落的日期：今天全部都過了，就是明天 */
export function getNextDate(spots: Spot[], now: Date): string {
  const today = getLocalDate(now, TAIWAN_TIME_ZONE);
  const isOver = spots.every((spot) => getSighting(spot, today).time <= now.getTime());
  return isOver ? addDays(today, 1) : today;
}
