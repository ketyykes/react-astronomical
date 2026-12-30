import type { Locale } from "@/i18n/config";
import { type FinderChart, getFinderChart } from "@/lib/astronomy/constellation-chart.server";
import { CONSTELLATIONS } from "@/lib/astronomy/constellations.server";
import { MOON_SIDES, type MoonSide } from "@/lib/astronomy/moon-neighbors.server";
import { getNextHighlights, type PlanetHighlight } from "@/lib/astronomy/planet-events.server";
import { getNextSeason } from "@/lib/astronomy/planet-seasons.server";
import { getSinglePlanetNight, type VisiblePlanetNight } from "@/lib/astronomy/planets.server";
import { getNightDate } from "@/lib/astronomy/sky-time";
import { CLEAR_CLOUD_COVER, CLOUDY_CLOUD_COVER } from "@/lib/astronomy/stargazing.server";
import {
  getJupiterMoons,
  getSkyPosition,
  getTelescopeView,
  type JupiterMoonId,
  type MoonState,
  type TelescopePlanet,
  type TelescopeView,
} from "@/lib/astronomy/telescope-view.server";
import {
  getPlanetsTonight,
  getPlanetsWithoutState,
  type PlanetTonight,
  type TonightOutlook,
} from "@/lib/astronomy/tonight-outlook.server";
import { getAfternoon } from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { getLocalDate, roundToMinute } from "@/lib/format-time";
import { PLANET_PAGE_IDS } from "@/lib/planet-path";
import { getCloudCover, type WeatherForecast } from "@/lib/weather.server";
import resources from "@/locales/all.server";
import { getStarName } from "@/locales/star-names.server";

import { JUPITER_FIELD_RADII } from "./jupiter-field";

/** 離太陽由近到遠；火星的頁面是 /mars，只用在前後連結 */
const ORDER = ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune"] as const;
export const HIGHLIGHT_COUNT = 5;
const HOUR = 3_600_000;
const DEGREE = Math.PI / 180;

const FINDER_RADIUS_DEGREES = 12;
// 說明位置用的星要亮到容易找
const GUIDE_STAR_MAGNITUDE = 4.5;
// 不到 1 度時分不出方向
const MIN_GUIDE_DEGREES = 1;

/** 圖上的位置，圓心 (0, 0) 為行星、半徑 100 為圖的邊緣；x 向右、y 向下 */
export interface MoonPoint {
  id: JupiterMoonId;
  state: MoonState;
  x: number;
  y: number;
}

export interface Finder extends Pick<FinderChart, "radiusDegrees" | "stars" | "lines"> {
  guide: { name: string; magnitude: number; degrees: number; side: MoonSide } | null;
  // 圖上的星與星座，名稱已是該語系的文字
  labels: { id: string; name: string; kind: "member" | "constellation"; x: number; y: number }[];
}

/** 望遠鏡裡的樣子；看不到又查不到下一次時沒有圖 */
export interface Figure extends TelescopeView {
  time: Date;
  // 畫的是下一次看得到的那一晚
  isNext: boolean;
  constellation: string;
  // 亮的一側朝哪邊
  sunSide: MoonSide;
  moons: MoonPoint[] | null;
  finder: Finder | null;
}

export type Highlight = PlanetHighlight &
  Pick<TelescopeView, "diameter" | "axisTilt" | "magnitude"> & {
    // 這一次所在的那一晚開始的日期
    night: string;
    // 那一晚最高的仰角（度），看不到時為 null
    altitude: number | null;
  };

export function isTelescopePlanet(id: string): id is TelescopePlanet {
  return (PLANET_PAGE_IDS as readonly string[]).includes(id);
}

function getMoonPoints(time: Date, { diameter, celestialNorthAngle }: TelescopeView): MoonPoint[] {
  const scale = 100 / (JUPITER_FIELD_RADII * (diameter / 2));
  const [sin, cos] = [
    Math.sin(celestialNorthAngle * DEGREE),
    Math.cos(celestialNorthAngle * DEGREE),
  ];
  return getJupiterMoons(time).map(({ id, state, east, north }) => {
    // 北朝上時東在左邊，再轉到從城市看出去的方向
    const [x, y] = [-east * scale, -north * scale];
    return { id, state, x: x * cos - y * sin, y: x * sin + y * cos };
  });
}

function getFinder(
  id: TelescopePlanet,
  time: Date,
  { celestialNorthAngle }: TelescopeView,
  locale: Locale,
): Finder {
  const chart = getFinderChart(
    getSkyPosition(id, time),
    celestialNorthAngle,
    FINDER_RADIUS_DEGREES,
  );
  const starNames = chart.namedStars.map((point) => {
    const constellation = CONSTELLATIONS.find(({ stars }) =>
      stars.some(({ id }) => id === point.id),
    )!;
    const star = constellation.stars.find(({ id }) => id === point.id)!;
    return { ...point, name: getStarName(star, constellation.id, locale) };
  });
  const [nearest] = starNames
    .filter(({ magnitude }) => magnitude <= GUIDE_STAR_MAGNITUDE)
    .map((star) => ({
      ...star,
      // 圖很小，投影造成的誤差不到 1%
      degrees: (Math.hypot(star.x, star.y) / 100) * FINDER_RADIUS_DEGREES,
    }))
    .filter(({ degrees }) => degrees >= MIN_GUIDE_DEGREES)
    .sort((a, b) => a.degrees - b.degrees);
  const { radiusDegrees, stars, lines, constellations } = chart;
  return {
    radiusDegrees,
    stars,
    lines,
    labels: [
      ...starNames.map(({ id, name, x, y }) => ({ id, name, x, y, kind: "member" as const })),
      ...constellations.map(({ id, x, y }) => ({
        id,
        name: resources[locale].constellations.names[id],
        x,
        y,
        kind: "constellation" as const,
      })),
    ],
    guide: nearest
      ? {
          name: nearest.name,
          magnitude: nearest.magnitude,
          degrees: nearest.degrees,
          // 由星指向行星
          side: getSide(Math.atan2(-nearest.x, nearest.y) / DEGREE),
        }
      : null,
  };
}

/** 從正上方順時針的角度是哪一邊 */
function getSide(angle: number): MoonSide {
  return MOON_SIDES[(Math.round(angle / 45) + 8) % 8];
}

export type CloudLevel = "clear" | "partly" | "mixed" | "cloudy" | "unknown";

/** 在天上的時段裡雲最少的一段；和行星頁用同一段，兩頁的說法才會一致 */
function getClearWindow(
  { start, end, isUpInWindow }: PlanetTonight,
  outlook: TonightOutlook | null,
  forecast: WeatherForecast | null,
): { start: Date; end: Date; isClear: boolean } | null {
  if (!isUpInWindow || !outlook?.window) return null;
  const { window } = outlook;
  return {
    start: start > window.start ? start : window.start,
    end: end < window.end ? end : window.end,
    isClear: isClearThroughout(window, forecast),
  };
}

/** 每小時的雲都少，和「適合觀星」的標準相同；只看平均的話，其中一小時可能多雲 */
function isClearThroughout(
  { start, end }: { start: Date; end: Date },
  forecast: WeatherForecast | null,
): boolean {
  for (let at = Math.floor(start.getTime() / HOUR) * HOUR; at < end.getTime(); at += HOUR) {
    const cloud = getCloudCover(forecast, new Date(at));
    if (cloud === null || cloud >= CLEAR_CLOUD_COVER) return false;
  }
  return true;
}

/** 整段雲少才說看得到，其中一段雲少時寫出是哪一段，整段雲多才說多半看不到 */
function getCloudLevel(
  { clouds }: PlanetTonight,
  clearWindow: ReturnType<typeof getClearWindow>,
): CloudLevel {
  if (!clouds) return "unknown";
  if (clouds.max < CLEAR_CLOUD_COVER) return "clear";
  if (clearWindow?.isClear) return "partly";
  return clouds.min >= CLOUDY_CLOUD_COVER ? "cloudy" : "mixed";
}

function getFigure(
  id: TelescopePlanet,
  { constellation }: VisiblePlanetNight,
  time: Date,
  isNext: boolean,
  city: City,
  locale: Locale,
): Figure {
  const view = getTelescopeView(id, time, city);
  const hasFinder = id === "uranus" || id === "neptune";
  return {
    ...view,
    time,
    isNext,
    constellation,
    sunSide: getSide(view.sunAngle),
    moons: id === "jupiter" ? getMoonPoints(time, view) : null,
    finder: hasFinder ? getFinder(id, time, view, locale) : null,
  };
}

/** 專頁需要的全部資料；night 是那一晚開始的日期，今晚才有 outlook */
export function getPlanetDetails(
  id: TelescopePlanet,
  {
    now,
    night,
    outlook,
    forecast,
  }: { now: Date; night: string; outlook: TonightOutlook | null; forecast: WeatherForecast | null },
  city: City,
  locale: Locale,
) {
  const evening = outlook ? now : getAfternoon(night, city);
  const single = getSinglePlanetNight(id, evening, city);
  const [planet] = outlook
    ? getPlanetsTonight(now, city, [single], outlook, forecast)
    : getPlanetsWithoutState([single]);
  const clearWindow = planet.isVisible ? getClearWindow(planet, outlook, forecast) : null;
  const next = planet.isVisible ? null : getNextSeason(id, night, city);

  const index = ORDER.indexOf(id);
  return {
    id,
    planet,
    clearWindow,
    cloudLevel: planet.isVisible ? getCloudLevel(planet, clearWindow) : null,
    next,
    figure: getNightFigure(),
    // 今晚的頁面寫現在的距離
    facts: getTelescopeView(id, planet.isVisible && !outlook ? planet.bestTime : evening, city),
    highlights: getNextHighlights(id, now, city, HIGHLIGHT_COUNT).map((event): Highlight => {
      const { diameter, axisTilt, magnitude } = getTelescopeView(id, event.time, city);
      // 看不看得到以點進去的那一晚為準
      const eventNight = getEventNight(event);
      const view = getSinglePlanetNight(id, getAfternoon(eventNight, city), city);
      const altitude = view.isVisible ? view.altitude : null;
      return { ...event, diameter, axisTilt, magnitude, night: eventNight, altitude };
    }),
    inner: ORDER[index - 1] ?? null,
    outer: ORDER[index + 1] ?? null,
  };

  // 大距依表上的日期：傍晚是那一天，清晨是前一天開始的那一晚；看不到時日期只是瞬間，不能用時刻判斷
  function getEventNight(event: PlanetHighlight): string {
    if (event.type !== "elongation") return getNightDate(event.date.getTime(), city.timeZone);
    const day = getLocalDate(event.date, city.timeZone);
    return event.direction === "east" ? day : addDays(day, -1);
  }

  function getNightFigure(): Figure | null {
    if (planet.isVisible) {
      return getFigure(id, planet, getFigureTime(planet), false, city, locale);
    }
    if (!next) return null;
    const nextNight = getSinglePlanetNight(id, getAfternoon(next.night, city), city);
    // 資料依同樣的標準預先算好，那一晚一定看得到
    return nextNight.isVisible
      ? getFigure(id, nextNight, nextNight.bestTime, true, city, locale)
      : null;
  }

  // 正在天上時畫現在，其他時候畫位置最高的時刻
  function getFigureTime({ current, bestTime }: PlanetTonight): Date {
    return current?.state === "up" ? new Date(roundToMinute(now.getTime())) : bestTime;
  }
}

export type PlanetDetails = ReturnType<typeof getPlanetDetails>;
