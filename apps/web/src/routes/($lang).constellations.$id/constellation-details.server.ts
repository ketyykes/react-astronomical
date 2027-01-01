import type { Locale } from "@/i18n/config";
import {
  getConstellationChart,
  getNearbyConstellations,
} from "@/lib/astronomy/constellation-chart.server";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import {
  type Constellation,
  type ConstellationPosition,
  CONSTELLATIONS,
  type ConstellationStar,
  getConstellationVisibility,
} from "@/lib/astronomy/constellations.server";
import type { ChartPoint } from "@/lib/astronomy/sky-chart.server";
import { getNightStart } from "@/lib/astronomy/tonight.server";
import { CITIES, type City, type CityId } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import { getProperName, getStarName } from "@/locales/star-names.server";

import { getConstellationDepth } from "./constellation-depth.server";

const MAX_ELSEWHERE_CITIES = 4;
// 名稱離圓心比這個近時，算不出有意義的方向（圖的半徑為 100）
const CENTER_RADIUS = 15;

/** 頁面列出的恆星，名稱已是該語系的文字 */
export interface NamedStar {
  id: string;
  name: string;
  // 星圖上的標示；沒有專有名稱時只寫編號
  chartName: string;
  designation: string;
  magnitude: number;
  distanceLightYears: number | null;
}

export interface Neighbor {
  id: IauConstellationId;
  // 圖上的方向，以方位角表示（北起順時針）；在圖的中間時為 null
  azimuth: number | null;
}

// 恆星一年中能到達的最高位置
function getCulmination({ declination }: ConstellationStar, city: City): ConstellationPosition {
  return {
    altitude: 90 - Math.abs(city.latitude - declination),
    azimuth: declination > city.latitude ? 0 : 180,
  };
}

// 圖上北在上、東在左
function getChartAzimuth({ x, y }: ChartPoint): number | null {
  if (Math.hypot(x, y) < CENTER_RADIUS) {
    return null;
  }
  return ((Math.atan2(-x, -y) * 180) / Math.PI + 360) % 360;
}

// 看得到整個星座的城市；每個時區只取一個，避免整串都是鄰近的城市
function getElsewhere({ south, north }: { south: number; north: number }): CityId[] {
  return CITIES.filter(({ latitude }) => latitude >= south && latitude <= north)
    .filter(
      (city, index, cities) =>
        cities.findIndex(({ timeZone }) => timeZone === city.timeZone) === index,
    )
    .slice(0, MAX_ELSEWHERE_CITIES)
    .map(({ id }) => id);
}

/** 在這個城市看不看得到，以及只看得到一部分時是哪幾顆星 */
export function getCityView(constellation: Constellation, now: Date, city: City, locale: Locale) {
  const { id, stars } = constellation;
  const visibility = getConstellationVisibility(constellation, now, city);
  const { status, visibleStarIds } = visibility;

  return {
    id,
    visibility,
    // 只看得到一部分時，看得到的恆星與各自的最高位置，由亮到暗；其他情形為空陣列
    visibleStars: stars
      .filter((star) => status === "partial" && visibleStarIds.includes(star.id))
      .map((star) => ({
        name: getStarName(star, id, locale),
        culmination: getCulmination(star, city),
      })),
  };
}

export type CityView = ReturnType<typeof getCityView>;

/** 專頁需要的全部資料，時刻與仰角以所選城市為準 */
export function getConstellationDetails(
  constellation: Constellation,
  now: Date,
  city: City,
  locale: Locale,
) {
  const { id, origin, areaSquareDegrees, stars } = constellation;
  const view = getCityView(constellation, now, city, locale);
  const { status, visibleLatitudes } = view.visibility;
  const chart = getConstellationChart(id);
  // 清單依拉丁文名稱排列，首尾相接
  const index = CONSTELLATIONS.indexOf(constellation);
  const count = CONSTELLATIONS.length;

  return {
    ...view,
    origin,
    area: areaSquareDegrees,
    areaRank:
      CONSTELLATIONS.filter((other) => other.areaSquareDegrees > areaSquareDegrees).length + 1,
    stars: stars.map((star): NamedStar => {
      const { designation, magnitude, distanceLightYears } = star;
      return {
        id: star.id,
        name: getStarName(star, id, locale),
        chartName: getProperName(star, locale) ?? designation,
        designation,
        magnitude,
        distanceLightYears,
      };
    }),
    elsewhere: status === "visible" ? [] : getElsewhere(visibleLatitudes),
    nightStart: getNightStart(now, city),
    depth: getConstellationDepth(
      constellation,
      stars.map((star) => getProperName(star, locale) ?? star.designation),
    ),
    // 城市當地的月份（1–12）
    currentMonth: Number(getLocalDate(now, city.timeZone).slice(5, 7)),
    chart,
    neighbors: getNearbyConstellations(chart).map((label): Neighbor => ({
      id: label.id,
      azimuth: getChartAzimuth(label),
    })),
    previous: CONSTELLATIONS[(index - 1 + count) % count].id,
    next: CONSTELLATIONS[(index + 1) % count].id,
  };
}

export type ConstellationDetails = ReturnType<typeof getConstellationDetails>;
