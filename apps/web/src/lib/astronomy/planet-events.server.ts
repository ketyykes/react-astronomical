import { Body, Observer, SearchAltitude } from "astronomy-engine";

import planetEventsData from "@/lib/astronomy/planet-events-data.json";
import {
  getSinglePlanetNight,
  type HiddenPlanetNight,
  type HiddenReason,
  type PlanetId,
  type VisiblePlanetNight,
} from "@/lib/astronomy/planets.server";
import { getNightDate, toLocalMoment } from "@/lib/astronomy/sky-time";
import {
  DARK_SKY_SUN_ALTITUDE,
  getHorizontalPosition,
  getNightStart,
  MIN_PLANET_ALTITUDE,
  PLANETS,
  type NakedEyePlanet,
} from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { roundToMinute } from "@/lib/format-time";

// 以下三種 Record 是 planet-events-data.json 的內容，與觀測地點無關。
// time 為 UTC 的 ISO 字串（到秒），角度單位為度

export interface OppositionRecord {
  type: "opposition";
  planet: Exclude<PlanetId, "mercury" | "venus">;
  time: string;
}

export interface ElongationRecord {
  type: "elongation";
  planet: "mercury" | "venus";
  time: string;
  // 東大距在黃昏看，西大距在黎明看
  direction: "east" | "west";
  // 與太陽的角距
  separation: number;
}

export interface ConjunctionRecord {
  type: "conjunction";
  // 依離太陽的順序
  planets: [NakedEyePlanet, NakedEyePlanet];
  // 地心角距最小的時刻
  time: string;
  separation: number;
  // 兩顆行星中離太陽較近者與太陽的角距
  sunSeparation: number;
}

export type PlanetEventRecord = OppositionRecord | ElongationRecord | ConjunctionRecord;

// 黃昏或黎明時的位置；相合取兩顆行星中較低的一顆
export type TwilightView =
  // isMorning 為 true 時在日出前看，否則在日落後看
  | { isVisible: true; bestTime: Date; altitude: number; azimuth: number; isMorning: boolean }
  | { isVisible: false; reason: HiddenReason };

type LocalEvent<EventRecord, View> = Omit<EventRecord, "time"> & { time: Date; view: View };

export type PlanetEvent =
  | LocalEvent<OppositionRecord, VisiblePlanetNight | HiddenPlanetNight>
  | LocalEvent<ElongationRecord, TwilightView>
  | LocalEvent<ConjunctionRecord, TwilightView>;

// 看不到相合時，離太陽較近的一顆小於此角距（度）即為離太陽太近；與行星當夜的判定一致
const NEAR_SUN_SEPARATION = MIN_PLANET_ALTITUDE - DARK_SKY_SUN_ALTITUDE;
const DAY = 86_400_000;
// 事件與當地觀賞時刻最多相差的天數
const MAX_VIEW_OFFSET_DAYS = 2;
// 有些季節黃昏或黎明逐日變晚，下一次可能在 24 小時又幾分鐘後，因此找 2 天
const TWILIGHT_SEARCH_DAYS = 2;

// 資料檔已依時間排序
const records = planetEventsData as PlanetEventRecord[];

// 事件前後各一次的黃昏（-1）或黎明（1）中，最低的行星仰角最高的那一次
function getTwilightView(
  planets: NakedEyePlanet[],
  time: Date,
  directions: (1 | -1)[],
  city: City,
): TwilightView {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const bodies = PLANETS.filter(({ id }) => planets.includes(id)).map(({ body }) => body);

  const [best] = directions
    .flatMap((direction) =>
      [-TWILIGHT_SEARCH_DAYS, TWILIGHT_SEARCH_DAYS].flatMap((limitDays) => {
        const twilight = SearchAltitude(
          Body.Sun,
          observer,
          direction,
          time,
          limitDays,
          DARK_SKY_SUN_ALTITUDE,
        );
        return twilight ? [{ bestTime: twilight.date, isMorning: direction === 1 }] : [];
      }),
    )
    .map(({ bestTime, isMorning }) => {
      const [lowest] = bodies
        .map((body) => getHorizontalPosition(body, bestTime, observer))
        .sort((a, b) => a.altitude - b.altitude);
      return { bestTime, isMorning, ...lowest };
    })
    .sort((a, b) => b.altitude - a.altitude);

  if (!best) {
    return { isVisible: false, reason: "noDarkness" };
  }
  if (best.altitude < MIN_PLANET_ALTITUDE) {
    return { isVisible: false, reason: best.altitude < 0 ? "belowHorizon" : "tooLow" };
  }
  const bestTime = new Date(roundToMinute(best.bestTime.getTime()));
  return { isVisible: true, ...best, bestTime };
}

function getLocalEvent(record: PlanetEventRecord, city: City): PlanetEvent {
  const time = new Date(record.time);

  if (record.type === "opposition") {
    return { ...record, time, view: getSinglePlanetNight(record.planet, time, city) };
  }
  if (record.type === "elongation") {
    const direction = record.direction === "east" ? -1 : 1;
    return { ...record, time, view: getTwilightView([record.planet], time, [direction], city) };
  }
  const view = getTwilightView(record.planets, time, [-1, 1], city);
  // 角距是相合當下的值，前後的黃昏或黎明仍可能看得到，因此先算可見性再判斷原因
  if (!view.isVisible && record.sunSeparation < NEAR_SUN_SEPARATION) {
    return { ...record, time, view: { isVisible: false, reason: "nearSun" } };
  }
  return { ...record, time, view };
}

// 時刻在 from 至 to（皆含）之間的行星大事，依時間排序。
// 當地可見性取用到該項時才計算：只要前幾項時請提早結束迴圈，要全部時再展開成陣列
export function* getPlanetEvents(from: Date, to: Date, city: City): Generator<PlanetEvent> {
  for (const record of records) {
    const time = Date.parse(record.time);
    if (time > to.getTime()) {
      return;
    }
    if (time >= from.getTime()) {
      yield getLocalEvent(record, city);
    }
  }
}

/** 一顆行星接下來幾次的衝或大距，從還沒過完的那一晚算起 */
export function getNextHighlights(planet: PlanetId, now: Date, city: City, count: number) {
  const nightStart = getNightStart(now, city);
  // 觀賞夜可能比事件的時刻晚，先多取幾天再篩
  const from = nightStart.getTime() - MAX_VIEW_OFFSET_DAYS * DAY;
  return records
    .filter(
      (record): record is OppositionRecord | ElongationRecord =>
        record.type !== "conjunction" &&
        record.planet === planet &&
        Date.parse(record.time) >= from,
    )
    .slice(0, count + 1)
    .map((record) => {
      const event = getLocalEvent(record, city) as Exclude<PlanetEvent, { type: "conjunction" }>;
      return { ...event, date: getViewingDate(event) };
    })
    .filter(({ date, time }) => date >= nightStart || time >= nightStart)
    .slice(0, count);
}

export type PlanetHighlight = ReturnType<typeof getNextHighlights>[number];

// date 是在當地觀賞的時刻，看不到時為事件本身的時刻
export type UpcomingPlanetEvent = PlanetEvent & { date: Date };

/** 在當地觀賞的時刻，看不到時為事件本身的時刻 */
export function getViewingDate(event: PlanetEvent): Date {
  if (!event.view.isVisible) {
    return event.time;
  }
  // 衝以觀賞夜開始的那一天為準，不用可能已過午夜的最佳時刻
  return "start" in event.view ? event.view.start : event.view.bestTime;
}

/** 未來 12 個月的行星大事，依當地觀賞時刻排序；觀賞夜或事件當夜的日出後才移除 */
export function getUpcomingPlanetEvents(now: Date, city: City): UpcomingPlanetEvent[] {
  const nightStart = getNightStart(now, city);
  const from = new Date(nightStart.getTime() - MAX_VIEW_OFFSET_DAYS * DAY);
  const to = new Date(now);
  to.setUTCFullYear(to.getUTCFullYear() + 1);

  return [...getPlanetEvents(from, to, city)]
    .map((event) => ({ ...event, date: getViewingDate(event) }))
    .filter(({ date, time }) => date >= nightStart || time >= nightStart)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

/**
 * 天象連到的頁面。看得到的相合連到那一刻的星空：相合常常只看得到幾分鐘，
 * 行星頁不列那麼短的，連過去會說看不到
 */
export function getPlanetEventPath(event: PlanetEvent, { timeZone }: City): string {
  if (event.type === "opposition" && event.planet === "mars") return "/mars";
  if (event.type === "conjunction" && event.view.isVisible) {
    const { date, time } = toLocalMoment(event.view.bestTime.getTime(), timeZone);
    return `/sky?${new URLSearchParams({ date, time })}`;
  }
  // 時刻在清晨時，屬於前一天開始的那一晚
  return `/planets?date=${getNightDate(getViewingDate(event).getTime(), timeZone)}`;
}
