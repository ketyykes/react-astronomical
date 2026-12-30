import {
  getLunarFestival,
  type LunarDate,
  type LunarFestival,
  toLunarDate,
} from "@/lib/astronomy/lunar-calendar";
import moonPhases from "@/lib/astronomy/moon-phases.json";
import {
  createMoonTrack,
  getMoonAltitude,
  getMoonPhase,
  getMoonTimes,
  isMoonUp,
} from "@/lib/astronomy/moon-times.server";
import { getSunDay } from "@/lib/astronomy/sun-times";
import {
  getPhaseName,
  INTERMEDIATE_PHASES,
  type MoonPhaseName,
} from "@/lib/astronomy/tonight.server";
import { addDays, FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";
import type { City, CityId } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import { createOffsetReader } from "@/lib/utc-offset";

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

/**
 * 日落到隔天日出之間，什麼時候看得到月亮：整晚、升起之後、落下之前、整晚看不到。
 * dusk 與 dawn 是新月前後很細的月亮，只有日落後或日出前的一小段時間在低空
 */
export type MoonVisibility =
  | { kind: "all" | "none" }
  | { kind: "afterRise" | "beforeSet" | "dawn" | "dusk"; time: Date };

/** 某一天晚上的月亮，月相取當地 21:00；時刻以月面上緣碰到平坦的地平線為準 */
export interface MoonNight extends MoonState {
  // YYYY-MM-DD，城市當地
  date: string;
  // 這個日期裡的朔弦望
  quarter: MoonQuarterEvent | null;
  lunar: LunarDate;
  festival: LunarFestival | null;
  visibility: MoonVisibility;
  // 那天晚上的這次升落，月出可能在隔天凌晨；整晚看不到時是日落前升起的那一次
  rise: Date;
  transit: Date;
  transitAltitude: number;
  set: Date;
}

export interface CalendarDay {
  // YYYY-MM-DD，城市當地
  date: string;
  phaseAngle: number;
  illumination: number;
  phase: MoonPhaseName;
  quarter?: MoonQuarterEvent;
  lunar: LunarDate;
  festival: LunarFestival | null;
  // 這個日期裡的月出與月落，沒有時為 null
  rise: Date | null;
  set: Date | null;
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

const QUARTER_NAMES: QuarterName[] = ["new", "firstQuarter", "full", "lastQuarter"];

const FIRST_MONTH = FIRST_DATE.slice(0, 7);
const LAST_MONTH = LAST_DATE.slice(0, 7);

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
// 相鄰兩次朔弦望平均相隔幾分鐘，和 scripts/generate-moon-phases.ts 相同
const QUARTER_MINUTES = (29.530588861 * 1440) / 4;
// 兩次月出至少相隔 24 小時；倫敦的月亮最長可以在天上 18 個多小時
const MIN_RISE_INTERVAL = 24 * HOUR;
const MAX_ABOVE_HORIZON = 20 * HOUR;
// 照亮比例低於 INVISIBLE 時離太陽不到 12 度，肉眼看不到；低於 THIN 時離太陽不到 24 度，只在曙暮光裡看得到
const INVISIBLE = 0.01;
const THIN = 0.04;
// 日落後或日出前，在天上不到這麼久的月亮太低、天色太亮，當作看不到
const MIN_VISIBLE = 30 * MINUTE;

/** 某一天的月相；沒有朔弦望的日子一律用中間月相，避免連續數天都顯示滿月 */
export function getDayPhase(phaseAngle: number, quarter?: MoonQuarterEvent | null): MoonPhaseName {
  return quarter?.name ?? INTERMEDIATE_PHASES[Math.floor(phaseAngle / 90)];
}

export function getMoonState(date: Date): MoonState {
  const state = getMoonPhase(date.getTime());
  return { ...state, phase: getPhaseName(state.phaseAngle) };
}

/** 第 index 次朔弦望，第 0 次是 1899 年 12 月的新月 */
function getQuarter(index: number): MoonQuarterEvent {
  const average = moonPhases.first + Math.round(index * QUARTER_MINUTES);
  return {
    name: QUARTER_NAMES[index % 4],
    time: new Date((average + moonPhases.offsets[index]) * MINUTE),
  };
}

/** from（含）以後的朔弦望，依時間排列；index 是在 moon-phases.json 的位置 */
export function* getQuarters(from: Date): Generator<MoonQuarterEvent & { index: number }> {
  // 和平均週期最多差一天多，從前一次開始找就不會漏掉
  const average = Math.floor((from.getTime() / MINUTE - moonPhases.first) / QUARTER_MINUTES);
  for (let index = Math.max(average - 1, 0); index < moonPhases.offsets.length; index += 1) {
    const quarter = getQuarter(index);
    if (quarter.time >= from) yield { ...quarter, index };
  }
}

export function getUpcomingQuarters(from: Date, count: number): MoonQuarterEvent[] {
  const events: MoonQuarterEvent[] = [];
  for (const { name, time } of getQuarters(from)) {
    if (events.length === count) break;
    events.push({ name, time });
  }
  return events;
}

/** 城市當地日期開始的時刻（毫秒） */
export function createDayStart({ timeZone }: City) {
  const getOffset = createOffsetReader(timeZone);
  return (date: string) => {
    const clock = Date.parse(date);
    return clock - getOffset(clock - getOffset(clock));
  };
}

/** 當地 21:00；日光節約時間在凌晨調整，由下一個午夜往回推就是當天的 21:00 */
export function getEvening(date: string, getDayStart: (date: string) => number): number {
  return getDayStart(addDays(date, 1)) - 3 * HOUR;
}

/** 今晚是哪一天的晚上；日出之前，仍是前一天開始的那一晚 */
export function getTonightDate(now: Date, city: City): string {
  const today = getLocalDate(now, city.timeZone);
  return now.getTime() < getSunDay(today, city).morning.horizon ? addDays(today, -1) : today;
}

/** 新月前後的照亮比例變化很快，要用月亮在低空、看得到的那一端：日落或日出 */
function getVisibility(
  { sunset, sunrise }: { sunset: number; sunrise: number },
  isUpAtSunset: boolean,
  { rise, set }: { rise: number | null; set: number | null },
): MoonVisibility {
  if (isUpAtSunset && set === null) return { kind: "all" };
  if (isUpAtSunset && set !== null && set - sunset >= MIN_VISIBLE) {
    const { illumination } = getMoonPhase(sunset);
    if (illumination >= INVISIBLE) {
      return { kind: illumination < THIN ? "dusk" : "beforeSet", time: new Date(set) };
    }
  }
  if (rise !== null && sunrise - rise >= MIN_VISIBLE) {
    const { illumination } = getMoonPhase(sunrise);
    if (illumination >= INVISIBLE) {
      return { kind: illumination < THIN ? "dawn" : "afterRise", time: new Date(rise) };
    }
  }
  return { kind: "none" };
}

/** 某一天晚上（日落到隔天日出）的月亮 */
export function getMoonNight(date: string, city: City): MoonNight {
  const getDayStart = createDayStart(city);
  const sunset = getSunDay(date, city).evening.horizon;
  const sunrise = getSunDay(addDays(date, 1), city).morning.horizon;
  const track = createMoonTrack(sunset - MIN_RISE_INTERVAL, sunrise + MAX_ABOVE_HORIZON);

  const night = getMoonTimes(sunset, sunrise, city, track);
  const isUpAtSunset = isMoonUp(sunset, city, track);
  const rise =
    isUpAtSunset || night.rise === null
      ? getMoonTimes(sunset - MIN_RISE_INTERVAL, sunset, city, track).rise!
      : night.rise;
  const { transit, set } = getMoonTimes(rise + MINUTE, rise + MAX_ABOVE_HORIZON, city, track);

  const lunar = toLunarDate(date);
  const [quarter] = getUpcomingQuarters(new Date(getDayStart(date)), 1);
  return {
    ...getMoonState(new Date(getEvening(date, getDayStart))),
    date,
    quarter: getLocalDate(quarter.time, city.timeZone) === date ? quarter : null,
    lunar,
    festival: getLunarFestival(lunar),
    visibility: getVisibility({ sunset, sunrise }, isUpAtSunset, night),
    rise: new Date(rise),
    transit: new Date(transit!),
    transitAltitude: getMoonAltitude(transit!, city, track),
    set: new Date(set!),
  };
}

/** 現在月亮是不是在地平線上，以及照亮比例 */
export function getMoonNow(now: Date, city: City): { isUp: boolean; illumination: number } {
  const time = now.getTime();
  return {
    isUp: isMoonUp(time, city, createMoonTrack(time, time + HOUR)),
    illumination: getMoonPhase(time).illumination,
  };
}

export function resolveMonth(value: string | null): string | null {
  const isMonth = value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
  return isMonth && value >= FIRST_MONTH && value <= LAST_MONTH ? value : null;
}

// monthIndex 從 0 起算，超出 0 至 11 時自動進退年份
function formatMonth(year: number, monthIndex: number): string {
  return new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 7);
}

function buildMoonMonth(month: string, city: City): MoonMonth {
  const [year, monthNumber] = month.split("-").map(Number);
  const dayCount = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const dates = Array.from({ length: dayCount }, (_, index) => addDays(`${month}-01`, index));
  const getDayStart = createDayStart(city);
  // 最後一筆是下個月 1 日，用來結束最後一天
  const starts = [...dates, addDays(dates.at(-1)!, 1)].map(getDayStart);
  const [first] = starts;
  const last = starts.at(-1)!;
  const track = createMoonTrack(first - MINUTE, last);

  // 朔弦望相隔約 7 天，同一天不會有兩個
  const quarters = new Map<string, MoonQuarterEvent>();
  for (const { name, time } of getQuarters(new Date(first))) {
    if (time.getTime() >= last) break;
    quarters.set(getLocalDate(time, city.timeZone), { name, time });
  }

  const days = dates.map((date, index): CalendarDay => {
    const start = starts[index];
    const end = starts[index + 1];
    const { phaseAngle, illumination } = getMoonPhase(getEvening(date, getDayStart));
    // 時刻四捨五入到分鐘：午夜前不到半分鐘的，是隔天的 00:00
    const { rise, set } = getMoonTimes(start - MINUTE / 2, end - MINUTE / 2, city, track);
    const quarter = quarters.get(date);
    const lunar = toLunarDate(date);
    return {
      date,
      phaseAngle,
      illumination,
      phase: getDayPhase(phaseAngle, quarter),
      quarter,
      lunar,
      festival: getLunarFestival(lunar),
      rise: rise === null ? null : new Date(rise),
      set: set === null ? null : new Date(set),
    };
  });

  return {
    month,
    days,
    firstWeekday: new Date(dates[0]).getUTCDay(),
    previous: month > FIRST_MONTH ? formatMonth(year, monthNumber - 2) : null,
    next: month < LAST_MONTH ? formatMonth(year, monthNumber) : null,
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
