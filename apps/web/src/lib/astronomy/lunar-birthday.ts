import { addDays, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";

import { type LunarDate, toLunarDate, toSolarDate } from "./lunar-calendar";

const UPCOMING_COUNT = 5;
const MAX_AGE = 100;

/** 某一年的農曆生日 */
export interface LunarBirthdayDate {
  // 國曆日期，YYYY-MM-DD
  date: string;
  // 三十日出生，但那個月只有 29 天，改用廿九
  isShortMonth: boolean;
}

export interface LunarBirthday {
  // 出生那天的農曆日期
  lunar: LunarDate;
  // 從今天起接下來五次，最晚到 2100 年
  upcoming: LunarBirthdayDate[];
  // 國曆與農曆生日落在同一天的日子（含已經過去的），到 lastYear 為止
  sameDays: (LunarBirthdayDate & { age: number })[];
  // 100 歲那年，最晚 2100 年
  lastYear: number;
}

/** 某個農曆年的生日；閏月出生的人在有同一個閏月的年份用閏月，其他年份用一般的同一個月 */
function getBirthdayInYear({ month, day, isLeap }: LunarDate, year: number): LunarBirthdayDate {
  // 沒有那個閏月時，會換算成別的月份
  const leapStart = toLunarDate(toSolarDate({ year, month, day: 1, isLeap: true }));
  const hasSameLeap = isLeap && leapStart.isLeap && leapStart.month === month;
  const date = toSolarDate({ year, month, day, isLeap: hasSameLeap });
  // 沒有三十的月份會換算成下個月初一
  const isShortMonth = toLunarDate(date).day !== day;
  return { date: isShortMonth ? addDays(date, -1) : date, isShortMonth };
}

/** 農曆生日；參數都是 YYYY-MM-DD，日期以國曆當天換算 */
export function getLunarBirthday(birthday: string, today: string): LunarBirthday {
  const lunar = toLunarDate(birthday);
  // 出生當天不算生日
  const start = birthday === today ? addDays(today, 1) : today;

  const upcoming: LunarBirthdayDate[] = [];
  for (let year = toLunarDate(today).year; upcoming.length < UPCOMING_COUNT; year += 1) {
    if (year > Number(LAST_DATE.slice(0, 4))) break;
    const next = getBirthdayInYear(lunar, year);
    if (next.date >= start && next.date <= LAST_DATE) upcoming.push(next);
  }

  const birthYear = Number(birthday.slice(0, 4));
  const lastYear = Math.min(birthYear + MAX_AGE, Number(LAST_DATE.slice(0, 4)));
  const sameDays: LunarBirthday["sameDays"] = [];
  for (let year = birthYear + 1; year <= lastYear; year += 1) {
    const date = `${year}${birthday.slice(4)}`;
    // 平年沒有 2 月 29 日
    if (!isSelectableDate(date)) continue;
    const match = getBirthdayInYear(lunar, toLunarDate(date).year);
    if (match.date === date) sameDays.push({ ...match, age: year - birthYear });
  }
  return { lunar, upcoming, sameDays, lastYear };
}
