import lunarYears from "./lunar-years.json";

const DAY = 86_400_000;
const FIRST_YEAR = 1899;

/** 農曆日期；year 是正月初一所在的西元年 */
export interface LunarDate {
  year: number;
  month: number;
  day: number;
  isLeap: boolean;
}

/** 和月亮有關的節日 */
export type LunarFestival = "newYearEve" | "newYear" | "lantern" | "midAutumn";

const FESTIVALS: Record<string, LunarFestival> = {
  "1-1": "newYear",
  "1-15": "lantern",
  "8-15": "midAutumn",
};

/** 農曆某一年的正月初一（1970 年起的天數）、閏月（沒有時為 0）與各月的天數 */
function getLunarYear(year: number) {
  // 由高到低：正月初一在 1 月 21 日之後幾天、閏月（4 位元）、各月是不是 30 天（13 位元）
  const code = lunarYears[year - FIRST_YEAR];
  const leapMonth = (code >> 13) & 15;
  return {
    // 正月初一都在 1 月 21 日到 2 月 21 日之間
    start: Date.UTC(year, 0, 21) / DAY + (code >> 17),
    leapMonth,
    lengths: Array.from({ length: leapMonth ? 13 : 12 }, (_, index) => 29 + ((code >> index) & 1)),
  };
}

/** 西元日期（YYYY-MM-DD，1900 到 2100 年）換算成農曆 */
export function toLunarDate(date: string): LunarDate {
  const target = Date.parse(date) / DAY;
  const solarYear = Number(date.slice(0, 4));
  const year = target < getLunarYear(solarYear).start ? solarYear - 1 : solarYear;
  const { start, leapMonth, lengths } = getLunarYear(year);

  let day = target - start;
  let index = 0;
  while (day >= lengths[index]) {
    day -= lengths[index];
    index += 1;
  }
  // 閏月排在同一個月份之後
  const isAfterLeap = leapMonth > 0 && index >= leapMonth;
  return {
    year,
    month: isAfterLeap ? index : index + 1,
    day: day + 1,
    isLeap: isAfterLeap && index === leapMonth,
  };
}

/** 這一天是不是和月亮有關的節日；閏月不算 */
export function getLunarFestival({ year, month, day, isLeap }: LunarDate): LunarFestival | null {
  // 除夕是一年的最後一天，十二月有時只有 29 天
  if (month === 12 && day === getLunarYear(year).lengths.at(-1)) return "newYearEve";
  return isLeap ? null : (FESTIVALS[`${month}-${day}`] ?? null);
}

/** 農曆日期換算成西元日期（YYYY-MM-DD）；日數超過那個月的天數時會進位到下個月 */
export function toSolarDate({ year, month, day, isLeap }: LunarDate): string {
  const { start, leapMonth, lengths } = getLunarYear(year);
  // 閏月與之後的月份往後移一個
  const isAfterLeap = isLeap || (leapMonth > 0 && month > leapMonth);
  const daysBefore = lengths
    .slice(0, isAfterLeap ? month : month - 1)
    .reduce((total, length) => total + length, 0);
  return new Date((start + daysBefore + day - 1) * DAY).toISOString().slice(0, 10);
}
