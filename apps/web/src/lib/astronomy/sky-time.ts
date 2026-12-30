import { addDays, isSelectableDate } from "@/lib/calendar-date";
import { formatTime, getLocalDate } from "@/lib/format-time";
import { createOffsetReader } from "@/lib/utc-offset";

/** 城市當地的日期（YYYY-MM-DD）與時刻（HH:MM） */
export interface LocalMoment {
  date: string;
  time: string;
}

const DAY = 86_400_000;
/** 時間滑桿一格是幾毫秒 */
export const SKY_TIME_STEP = 5 * 60_000;

/** 當地時刻換算成毫秒；日光節約時間跳過的時刻往後移，重複的時刻取第一次 */
export function toInstant({ date, time }: LocalMoment, timeZone: string): number {
  const getOffset = createOffsetReader(timeZone);
  const clock = Date.parse(`${date}T${time}:00Z`);
  // 調整時鐘前後的時差；大多數日子兩者相同
  const [before, after] = [clock - DAY, clock + DAY].map((near) => clock - getOffset(near));
  const isBefore = clock - getOffset(before) === before;
  const isAfter = clock - getOffset(after) === after;
  return isAfter && !isBefore ? after : before;
}

export function toLocalMoment(instant: number, timeZone: string): LocalMoment {
  const date = new Date(instant);
  return { date: getLocalDate(date, timeZone), time: formatTime(date, "en", timeZone) };
}

// 只指定日期時，看那天晚上的這個時刻；天色還不夠暗時由頁面往後延
export const DEFAULT_SKY_TIME = "21:00";

/** 網址的 date 與 time；沒有日期，或任何一個無效時為 null */
export function parseMoment(params: URLSearchParams): LocalMoment | null {
  const date = params.get("date");
  const time = params.get("time") ?? DEFAULT_SKY_TIME;
  if (date === null || !isSelectableDate(date)) return null;
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? { date, time } : null;
}

/** 那一刻所在的一天：當地正午到隔天正午（毫秒） */
export function getNoonToNoon({ date, time }: LocalMoment, timeZone: string) {
  const day = time >= "12:00" ? date : addDays(date, -1);
  return {
    start: toInstant({ date: day, time: "12:00" }, timeZone),
    end: toInstant({ date: addDays(day, 1), time: "12:00" }, timeZone),
  };
}

/** 時刻所在的那一晚（正午到隔天正午）開始的日期 */
export function getNightDate(time: number, timeZone: string): string {
  const moment = toLocalMoment(time, timeZone);
  return moment.time < "12:00" ? addDays(moment.date, -1) : moment.date;
}
