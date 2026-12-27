import {
  Body,
  Illumination,
  Libration,
  MoonPhase,
  NextMoonQuarter,
  SearchMoonQuarter,
  type MoonQuarter,
} from "astronomy-engine";

import {
  getLatestNoon,
  getMoonPhaseName,
  INTERMEDIATE_PHASES,
  type MoonPhaseName,
} from "@/lib/astronomy/tonight.server";
import type { City, CityId } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

export interface MoonState {
  phase: MoonPhaseName;
  // 0 至 360 度，0 新月、180 滿月
  phaseAngle: number;
  illumination: number;
  distanceKm: number;
}

export type QuarterName = "new" | "firstQuarter" | "full" | "lastQuarter";

export interface MoonQuarterEvent {
  name: QuarterName;
  time: Date;
}

export interface CalendarDay {
  // YYYY-MM-DD，城市當地
  date: string;
  phaseAngle: number;
  illumination: number;
  phase: MoonPhaseName;
  quarter?: MoonQuarterEvent;
}

export interface MoonMonth {
  // YYYY-MM
  month: string;
  days: CalendarDay[];
  // 0 為週日
  firstWeekday: number;
  previous: string | null;
  next: string | null;
  // 可選月份的範圍（含）
  first: string;
  last: string;
}

// 順序與 astronomy-engine 的 quarter 編號一致
const QUARTER_NAMES: QuarterName[] = ["new", "firstQuarter", "full", "lastQuarter"];

const FIRST_MONTH = "1900-01";
const LAST_MONTH = "2100-12";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export function getMoonState(date: Date): MoonState {
  return {
    phase: getMoonPhaseName(date),
    phaseAngle: MoonPhase(date),
    illumination: Illumination(Body.Moon, date).phase_fraction,
    distanceKm: Libration(date).dist_km,
  };
}

function toQuarterEvent({ quarter, time }: MoonQuarter): MoonQuarterEvent {
  return { name: QUARTER_NAMES[quarter], time: time.date };
}

export function getUpcomingQuarters(from: Date, count: number): MoonQuarterEvent[] {
  const events: MoonQuarterEvent[] = [];
  let quarter = SearchMoonQuarter(from);

  while (events.length < count) {
    events.push(toQuarterEvent(quarter));
    quarter = NextMoonQuarter(quarter);
  }
  return events;
}

export function resolveMonth(value: string | null, now: Date, city: City): string {
  if (value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    if (value >= FIRST_MONTH && value <= LAST_MONTH) {
      return value;
    }
  }
  return getLocalDate(now, city.timeZone).slice(0, 7);
}

// monthIndex 從 0 起算，超出 0 至 11 時自動進退年份
function formatMonth(year: number, monthIndex: number): string {
  return new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 7);
}

function buildMoonMonth(month: string, city: City): MoonMonth {
  const [year, monthNumber] = month.split("-").map(Number);
  const monthIndex = monthNumber - 1;
  const monthStart = Date.UTC(year, monthIndex, 1);
  const dayCount = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  // 前後多抓兩天以涵蓋時差；朔弦望相隔約 7 天，同一天不會有兩個
  const quarters = new Map<string, MoonQuarterEvent>();
  let quarter = SearchMoonQuarter(new Date(monthStart - 2 * DAY));
  while (quarter.time.date.getTime() < monthStart + (dayCount + 2) * DAY) {
    const event = toQuarterEvent(quarter);
    quarters.set(getLocalDate(event.time, city.timeZone), event);
    quarter = NextMoonQuarter(quarter);
  }

  const days: CalendarDay[] = [];
  for (let day = 1; day <= dayCount; day++) {
    const date = `${month}-${String(day).padStart(2, "0")}`;
    // 以隔日 00:00 UTC 回推，可取得當日的當地正午；日光節約時間在凌晨轉換，正午加 9 小時即為 21:00
    const noon = getLatestNoon(new Date(Date.UTC(year, monthIndex, day + 1)), city);
    const evening = new Date(noon.getTime() + 9 * HOUR);
    const phaseAngle = MoonPhase(evening);
    const illumination = Illumination(Body.Moon, evening).phase_fraction;
    const event = quarters.get(date);

    days.push({
      date,
      phaseAngle,
      illumination,
      // 沒有朔弦望的日子一律用中間月相，避免連續數天都顯示滿月
      phase: event?.name ?? INTERMEDIATE_PHASES[Math.floor(phaseAngle / 90)],
      quarter: event,
    });
  }

  return {
    month,
    days,
    firstWeekday: new Date(monthStart).getUTCDay(),
    previous: month > FIRST_MONTH ? formatMonth(year, monthIndex - 1) : null,
    next: month < LAST_MONTH ? formatMonth(year, monthIndex + 1) : null,
    first: FIRST_MONTH,
    last: LAST_MONTH,
  };
}

// 每個城市只保留最近查詢的月份，避免記憶體無限增加
const cache = new Map<CityId, MoonMonth>();

export function getMoonMonth(month: string, city: City): MoonMonth {
  const cached = cache.get(city.id);
  if (cached?.month === month) {
    return cached;
  }
  const calendar = buildMoonMonth(month, city);
  cache.set(city.id, calendar);
  return calendar;
}
