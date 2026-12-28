// 瀏覽器與伺服器共用的生日驗證（不可匯入 astronomy-engine）
import type { City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import { EARLIEST_BIRTHDAY } from "@/lib/mars-units";

// malformed：不是 YYYY-MM-DD；nonexistent：沒有這一天，例如 2 月 30 日
export type BirthdayError = "malformed" | "nonexistent" | "tooEarly" | "future";

/** 可以輸入的日期範圍（含），格式為 YYYY-MM-DD；最後一天是城市當地的今天 */
export function getBirthdayRange(city: City, now: Date): { first: string; last: string } {
  return { first: EARLIEST_BIRTHDAY, last: getLocalDate(now, city.timeZone) };
}

/** 生日的問題；沒有問題時為 null */
export function getBirthdayError(value: string, city: City, now: Date): BirthdayError | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "malformed";
  }
  // 不存在的日期可能無法解析，也可能進位到下個月
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    return "nonexistent";
  }

  const { first, last } = getBirthdayRange(city, now);
  if (value < first) {
    return "tooEarly";
  }
  if (value > last) {
    return "future";
  }
  return null;
}
