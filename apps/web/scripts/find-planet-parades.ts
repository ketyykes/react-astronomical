import { Body, Observer, SearchAltitude } from "astronomy-engine";

import type {
  CityParades,
  CompleteParade,
  ParadeRecord,
  ParadeSegment,
} from "@/lib/astronomy/planet-parades.server";
import {
  DARK_SKY_SUN_ALTITUDE,
  getAfternoon,
  getBestPosition,
  getNightStart,
  getPlanetWindow,
  MIN_PLANET_ALTITUDE,
  MIN_PLANET_DURATION,
  type NakedEyePlanet,
} from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import { CITIES, type City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

const BODIES: [NakedEyePlanet, Body][] = [
  ["mercury", Body.Mercury],
  ["venus", Body.Venus],
  ["mars", Body.Mars],
  ["jupiter", Body.Jupiter],
  ["saturn", Body.Saturn],
];
// 三顆幾乎每年都有，四顆以上才算
const MIN_PARADE_PLANETS = 4;
// 五顆到齊往往不到 5 分鐘，1 分鐘以上就算，由頁面寫出有多短
const MIN_COMPLETE_DURATION = 60_000;
const FIRST_NIGHT = "2026-12-01";
const LAST_NIGHT = "2035-12-31";

interface Gathering {
  planets: NakedEyePlanet[];
  start: Date;
  end: Date;
}

const getLength = ({ start, end }: { start: Date; end: Date }) => end.getTime() - start.getTime();
const getBestLength = ({ start, end }: { start: string; end: string }) =>
  Date.parse(end) - Date.parse(start);

/** 那一晚各行星高於 10 度的時段；標準和行星頁相同，但不取整，門檻與長短才比得準 */
function getWindows(night: string, city: City): Gathering[] {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const nightStart = getNightStart(getAfternoon(night, city), city);
  const search = (direction: 1 | -1) =>
    SearchAltitude(Body.Sun, observer, direction, nightStart, 1, DARK_SKY_SUN_ALTITUDE)?.date;
  const [darkStart, darkEnd] = [search(-1), search(1)];
  if (!darkStart || !darkEnd) return [];

  return BODIES.flatMap(([id, body]) => {
    const { bestTime, altitude } = getBestPosition(body, darkStart, darkEnd, observer);
    if (altitude < MIN_PLANET_ALTITUDE) return [];
    return [{ planets: [id], ...getPlanetWindow(body, bestTime, darkStart, darkEnd, observer) }];
  });
}

/** 同時在天上最多顆、其次最久的一段；不到四顆或太短時為 null */
function getGathering(windows: Gathering[]): Gathering | null {
  // 一段的起點一定是某顆行星升起的時刻
  const candidates = windows.flatMap(({ start }) => {
    const sorted = windows
      .filter((other) => other.start <= start && other.end > start)
      .sort((a, b) => b.end.getTime() - a.end.getTime());
    // 由最晚落下的開始，一次多算一顆
    return sorted.map((last, index): Gathering => {
      const members = sorted.slice(0, index + 1);
      return {
        planets: windows.filter((item) => members.includes(item)).flatMap(({ planets }) => planets),
        start,
        end: last.end,
      };
    });
  });
  const [best] = candidates
    .filter(
      (item) => item.planets.length >= MIN_PARADE_PLANETS && getLength(item) >= MIN_PLANET_DURATION,
    )
    .sort((a, b) => b.planets.length - a.planets.length || getLength(b) - getLength(a));
  return best ?? null;
}

/** 五顆同時在天上的時段 */
function getComplete(windows: Gathering[]): Omit<Gathering, "planets"> | null {
  if (windows.length < BODIES.length) return null;
  const start = new Date(Math.max(...windows.map((item) => item.start.getTime())));
  const end = new Date(Math.min(...windows.map((item) => item.end.getTime())));
  return getLength({ start, end }) >= MIN_COMPLETE_DURATION ? { start, end } : null;
}

function findCityParades(city: City): CityParades {
  const parades: ParadeRecord[] = [];
  const complete: CompleteParade[] = [];
  let lastNight = "";

  /** 看得到的當地日期；仍是那一晚開始的日期就是傍晚，過了午夜是清晨 */
  function getSession(night: string, start: Date) {
    const date = getLocalDate(start, city.timeZone);
    return { date, session: date === night ? "evening" : "morning" } as const;
  }

  for (let night = FIRST_NIGHT; night <= LAST_NIGHT; night = addDays(night, 1)) {
    const windows = getWindows(night, city);
    const all = getComplete(windows);
    if (all) {
      const times = { start: all.start.toISOString(), end: all.end.toISOString() };
      complete.push({ ...getSession(night, all.start), night, ...times });
    }

    const gathering = getGathering(windows);
    if (!gathering) continue;

    const { planets } = gathering;
    const { date, session } = getSession(night, gathering.start);
    const best = {
      night,
      start: gathering.start.toISOString(),
      end: gathering.end.toISOString(),
    };
    const segment: ParadeSegment = { start: date, end: date, planets, best, lastEnd: best.end };

    const last = parades.at(-1);
    const isNext = last?.session === session && addDays(lastNight, 1) === night;
    lastNight = night;
    if (!last || !isNext) {
      parades.push({ session, start: date, end: date, segments: [segment] });
      continue;
    }
    last.end = date;
    const current = last.segments.at(-1)!;
    if (current.planets.join() !== planets.join()) {
      last.segments.push(segment);
      continue;
    }
    current.end = date;
    current.lastEnd = best.end;
    if (getBestLength(best) > getBestLength(current.best)) current.best = best;
  }
  return { parades, complete };
}

/** 逐晚找出各城市的行星連珠，由 generate-planet-parades.ts 使用 */
export function findPlanetParades(): Record<string, CityParades> {
  return Object.fromEntries(CITIES.map((city) => [city.id, findCityParades(city)]));
}
