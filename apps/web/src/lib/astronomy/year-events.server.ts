import { type AstroTime, Seasons } from "astronomy-engine";

import type { Eclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { getLocalEclipse } from "@/lib/astronomy/eclipse-simulation.server";
import { getEclipses } from "@/lib/astronomy/eclipses.server";
import { METEOR_SHOWERS, type MeteorShowerId } from "@/lib/astronomy/meteor-showers";
import {
  getPeakTime,
  getShowerNight,
  type ShowerNight,
} from "@/lib/astronomy/meteor-showers.server";
import { getNotableApproaches, type MoonApproach } from "@/lib/astronomy/moon-neighbors.server";
import { getMoonYear } from "@/lib/astronomy/moon-year.server";
import { getQuarters } from "@/lib/astronomy/moon.server";
import {
  getPlanetEvents,
  getViewingDate,
  type PlanetEvent,
} from "@/lib/astronomy/planet-events.server";
import { CITIES, type City, type CityId } from "@/lib/cities";
import { type EclipseType, getBestTime, getFullSeconds } from "@/lib/eclipse-format";
import { findEclipseMap } from "@/lib/eclipse-map/eclipse-map.server";
import { getLocalDate, toWholeMinute } from "@/lib/format-time";
import { getRegionCode } from "@/lib/world/region";

interface BaseEvent {
  id: string;
  // 開始看得到的時刻；看不到的天象、滿月與四季為發生的時刻
  begin: Date;
  // begin 的當地日期（YYYY-MM-DD），整年天象列在這一天
  date: string;
  // 不含語系前綴的站內路徑，可能已有查詢參數
  path: string;
}

export type SeasonName = "marchEquinox" | "juneSolstice" | "septemberEquinox" | "decemberSolstice";

export type EclipseEvent = BaseEvent & {
  type: "eclipse";
  // 全球的類型
  eclipse: EclipseType;
  // 所選城市看到的類型與遮蔽比例，看不到時為 null
  local:
    | (EclipseType & {
        obscuration: number;
        // 看得到的時段中遮得最多的時刻
        time: Date;
        end: Date;
        // 月食食甚時月亮在地平線下；peak 是全球的食甚
        isPeakHidden: boolean;
        peak: Date;
        // 看得到的全食或環食長度，沒有時為 0
        fullSeconds: number;
        // 月全食的全食階段都在地平線下
        isTotalityHidden: boolean;
        // 月全食途中月亮在食甚之前落下時，為全食開始的時刻，否則為 null
        totalBeginBeforeMoonset: Date | null;
      })
    | null;
  // 看得到的其他城市與當地看到的類型，每個時區一個
  elsewhere: { id: CityId; kind: EclipseType["kind"] }[];
  // 全食或環食最久的地點與長度；沒有中心線時為遮得最多的地點，月食與日偏食沒有
  region: string | null;
  durationSeconds: number | null;
};

export type YearEvent =
  | EclipseEvent
  | (BaseEvent & {
      type: "meteorShower";
      shower: MeteorShowerId;
    } & Pick<ShowerNight, "best" | "isRadiantNeverUp">)
  | (BaseEvent & {
      type: "fullMoon";
      distanceKm: number;
      // 這一年離地球最近的滿月，看起來比最小的滿月寬多少百分比；其他滿月為 null
      widerPercent: number | null;
    })
  | (BaseEvent & { type: "newMoon" })
  | (BaseEvent & PlanetEvent)
  // begin 是看得到時最靠近的一刻
  | (BaseEvent & { type: "moonApproach" } & Pick<MoonApproach, "planet" | "separation" | "side">)
  | (BaseEvent & { type: "season"; season: SeasonName });

const DAY = 86_400_000;
// 時差、觀賞的夜晚與事件本身的時刻，合計最多相差的期間
const MARGIN = 3 * DAY;
const MAX_ELSEWHERE_CITIES = 3;
const MAX_HIGHLIGHTS = 6;
// 理想暗空下每小時至少幾顆才算重點
const HIGHLIGHT_SHOWER_RATE = 50;
// 相距幾度以內的行星相合才算重點
const HIGHLIGHT_SEPARATION = 1;

/** 看得到的城市中每個時區取一個，避免整串都是鄰近的城市 */
function getElsewhere(eclipse: Eclipse): EclipseEvent["elsewhere"] {
  const visible = CITIES.filter(({ id }) => eclipse.cities[id]);
  return visible
    .filter(({ timeZone }, index) => visible.findIndex((c) => c.timeZone === timeZone) === index)
    .slice(0, MAX_ELSEWHERE_CITIES)
    .map(({ id }) => ({ id, kind: getLocalEclipse(eclipse, id).kind }));
}

/** 所選城市看得到的情形 */
function getLocalView(eclipse: Eclipse, city: City): EclipseEvent["local"] {
  const view = eclipse.cities[city.id];
  if (!view) {
    return null;
  }
  const contacts = eclipse.type === "lunar" ? eclipse.contacts : eclipse.cities[city.id]!;
  const fullSeconds = getFullSeconds(contacts, view);
  const setsDuringTotality =
    eclipse.type === "lunar" && fullSeconds > 0 && view.visibleEnd < eclipse.peak;

  return {
    ...getLocalEclipse(eclipse, city.id),
    time: toWholeMinute(getBestTime(eclipse, city.id)),
    end: toWholeMinute(view.visibleEnd),
    isPeakHidden:
      eclipse.type === "lunar" &&
      (eclipse.peak < view.visibleBegin || eclipse.peak > view.visibleEnd),
    peak: toWholeMinute(eclipse.peak),
    fullSeconds,
    isTotalityHidden: eclipse.type === "lunar" && eclipse.kind === "total" && fullSeconds === 0,
    totalBeginBeforeMoonset: setsDuringTotality ? toWholeMinute(contacts.totalBegin!) : null,
  };
}

function getEclipseEvent(eclipse: Eclipse, city: City): Omit<EclipseEvent, "date"> {
  const view = eclipse.cities[city.id];
  // 有些日環食在路徑一端最久，不是食甚地點
  const longest =
    findEclipseMap(eclipse.slug)?.path?.longest ??
    (eclipse.type === "solar" ? eclipse.greatest : undefined);

  return {
    type: "eclipse",
    id: eclipse.slug,
    // 當地看不到的只寫日期，不取整分，才不會變成隔天
    begin: view ? toWholeMinute(view.visibleBegin) : new Date(eclipse.peak),
    path: `/eclipses/${eclipse.slug}`,
    // type 與 kind 的組合來自同一筆資料，展開後 TypeScript 無法保留兩者的對應
    eclipse: { type: eclipse.type, kind: eclipse.kind } as EclipseType,
    local: getLocalView(eclipse, city),
    elsewhere: view ? [] : getElsewhere(eclipse),
    region: longest ? getRegionCode(longest.latitude, longest.longitude) : null,
    durationSeconds: longest?.durationSeconds ?? null,
  };
}

function getShowerEvents(year: number, city: City) {
  return METEOR_SHOWERS.map((shower) => {
    const peak = getPeakTime(shower, year);
    const { best, isRadiantNeverUp } = getShowerNight(shower, peak, city);
    return {
      type: "meteorShower" as const,
      id: `${shower.id}-${year}`,
      begin: best?.from ?? peak,
      path: `/meteor-showers/${shower.id}`,
      shower: shower.id,
      best,
      isRadiantNeverUp,
    };
  });
}

function getFullMoonEvents(year: number, city: City) {
  const { fullMoons, largest, smallest } = getMoonYear(year, city);
  const widerPercent = Math.round((smallest.distanceKm / largest.distanceKm - 1) * 100);

  return fullMoons.map((fullMoon) => ({
    type: "fullMoon" as const,
    id: `full-moon-${fullMoon.time.toISOString().slice(0, 10)}`,
    begin: fullMoon.time,
    path: `/moon?date=${fullMoon.date}`,
    distanceKm: fullMoon.distanceKm,
    widerPercent: fullMoon === largest ? widerPercent : null,
  }));
}

function getNewMoonEvents(from: Date, to: Date, { timeZone }: City) {
  const events = [];
  for (const { name, time } of getQuarters(from)) {
    if (time > to) break;
    if (name !== "new") continue;
    const date = getLocalDate(time, timeZone);
    events.push({
      type: "newMoon" as const,
      id: `new-moon-${date}`,
      begin: time,
      path: `/moon?date=${date}`,
    });
  }
  return events;
}

function getPlanetYearEvents(from: Date, to: Date, city: City) {
  return [...getPlanetEvents(from, to, city)].map((event) => {
    const planets = event.type === "conjunction" ? event.planets : [event.planet];
    return {
      ...event,
      id: `${planets.join("-")}-${event.type}-${event.time.toISOString().slice(0, 10)}`,
      begin: getViewingDate(event),
      path: event.type === "opposition" && event.planet === "mars" ? "/mars" : "/planets",
    };
  });
}

function getMoonApproachEvents(from: Date, to: Date, city: City) {
  return getNotableApproaches(from, to, city).map(({ planet, date, time, separation, side }) => ({
    type: "moonApproach" as const,
    id: `moon-${planet}-${date}`,
    begin: time,
    path: `/moon?date=${date}`,
    planet,
    separation,
    side,
  }));
}

function getSeasonEvents(year: number, { timeZone }: City) {
  const { mar_equinox, jun_solstice, sep_equinox, dec_solstice } = Seasons(year);
  const seasons: [SeasonName, AstroTime][] = [
    ["marchEquinox", mar_equinox],
    ["juneSolstice", jun_solstice],
    ["septemberEquinox", sep_equinox],
    ["decemberSolstice", dec_solstice],
  ];

  return seasons.map(([season, { date }]) => ({
    type: "season" as const,
    id: `${season}-${year}`,
    begin: toWholeMinute(date),
    // 四季來自地球在軌道上的位置，連到當天的太陽系俯瞰圖
    path: `/solar-system?date=${getLocalDate(date, timeZone)}`,
    season,
  }));
}

/** 該年（城市當地日期）的所有天象，依開始的時刻排序；當地看不到的也列入 */
export function getYearEvents(year: number, city: City): YearEvent[] {
  const from = new Date(Date.UTC(year, 0, 1) - MARGIN);
  const to = new Date(Date.UTC(year + 1, 0, 1) + MARGIN);

  return [
    ...getEclipses(from, to).map((eclipse) => getEclipseEvent(eclipse, city)),
    ...getShowerEvents(year, city),
    ...getFullMoonEvents(year, city),
    ...getNewMoonEvents(from, to, city),
    ...getPlanetYearEvents(from, to, city),
    ...getMoonApproachEvents(from, to, city),
    ...getSeasonEvents(year, city),
  ]
    .map((event): YearEvent => ({ ...event, date: getLocalDate(event.begin, city.timeZone) }))
    .filter(({ date }) => date.startsWith(`${year}-`))
    .sort((a, b) => a.begin.getTime() - b.begin.getTime());
}

/** 重點的優先順序，數字小的優先；不是重點時為 null */
function getPriority(event: YearEvent): number | null {
  if (event.type === "eclipse") {
    const { eclipse, local } = event;
    if (eclipse.kind === "penumbral") {
      return null;
    }
    if (local) {
      return 0;
    }
    if (eclipse.type === "lunar" || eclipse.kind === "partial") {
      return null;
    }
    // 當地看不到的日環食沒有日全食少見，排在最後
    return eclipse.kind === "annular" ? 6 : 1;
  }
  if (event.type === "opposition") {
    return event.planet === "mars" && event.view.isVisible ? 2 : null;
  }
  if (event.type === "meteorShower") {
    const { best } = event;
    const isGood = best && best.rate >= HIGHLIGHT_SHOWER_RATE && best.interference !== "severe";
    return isGood ? 3 : null;
  }
  if (event.type === "fullMoon") {
    return event.widerPercent === null ? null : 4;
  }
  if (event.type === "conjunction") {
    return event.separation <= HIGHLIGHT_SEPARATION && event.view.isVisible ? 5 : null;
  }
  return null;
}

function getSeparation(event: YearEvent): number {
  return event.type === "conjunction" ? event.separation : 0;
}

/** 這一年最值得看的幾項，依日期排序；超過 6 項時依 getPriority 的順序取捨 */
export function getHighlights(events: YearEvent[]): YearEvent[] {
  const selected = events
    .map((event) => ({ event, priority: getPriority(event) }))
    .filter((item): item is { event: YearEvent; priority: number } => item.priority !== null)
    // 優先順序相同時維持日期順序，相合則以靠得較近的優先
    .sort((a, b) => a.priority - b.priority || getSeparation(a.event) - getSeparation(b.event))
    .slice(0, MAX_HIGHLIGHTS)
    .map(({ event }) => event);

  return events.filter((event) => selected.includes(event));
}
