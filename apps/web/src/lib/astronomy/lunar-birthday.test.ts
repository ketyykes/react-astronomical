import { expect, test } from "vite-plus/test";

import { addDays, FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";

import { getLunarBirthday } from "./lunar-birthday";
import { toLunarDate, toSolarDate } from "./lunar-calendar";

test("solar_date_reverses_lunar_date", () => {
  for (let date = FIRST_DATE; date <= LAST_DATE; date = addDays(date, 1)) {
    expect(toSolarDate(toLunarDate(date))).toBe(date);
  }
});

test("next_lunar_birthdays_are_listed", () => {
  const { lunar, upcoming } = getLunarBirthday("1995-08-17", "2026-12-31");
  expect(lunar).toEqual({ year: 1995, month: 7, day: 22, isLeap: false });
  // 香港天文台的對照表：2027 至 2031 年的農曆七月廿二
  expect(upcoming).toEqual([
    { date: "2027-08-23", isShortMonth: false },
    { date: "2028-09-10", isShortMonth: false },
    { date: "2029-08-31", isShortMonth: false },
    { date: "2030-08-20", isShortMonth: false },
    { date: "2031-09-08", isShortMonth: false },
  ]);

  // 當天就是農曆生日時從今天開始列，過了就從下一年開始
  expect(getLunarBirthday("1995-08-17", "2027-08-23").upcoming[0].date).toBe("2027-08-23");
  expect(getLunarBirthday("1995-08-17", "2027-08-24").upcoming[0].date).toBe("2028-09-10");
  // 出生當天不算第一次生日
  expect(getLunarBirthday("2026-12-31", "2026-12-31").upcoming[0].date).toBe("2027-12-20");
  // 國曆年初還沒過農曆年，那年的農曆生日可能在國曆的下一年
  expect(getLunarBirthday("1990-01-20", "2026-12-31").upcoming[0].date).toBe("2027-01-31");
  // 只列到 2100 年
  expect(getLunarBirthday("2020-08-17", "2099-01-01").upcoming).toHaveLength(2);
});

test("leap_month_and_thirtieth_birthdays_have_a_date_every_year", () => {
  // 1995-10-09 是閏八月十五，2052 年以前都沒有閏八月，用一般的八月十五
  const leap = getLunarBirthday("1995-10-09", "2026-12-31");
  expect(leap.lunar).toMatchObject({ month: 8, day: 15, isLeap: true });
  expect(leap.upcoming[0]).toEqual({ date: "2027-09-15", isShortMonth: false });

  // 1987-08-05 是閏六月十一；2025 年也有閏六月，就用閏六月，其他年份用六月
  expect(
    getLunarBirthday("1987-08-05", "2024-12-31")
      .upcoming.slice(0, 2)
      .map(({ date }) => toLunarDate(date)),
  ).toEqual([
    { year: 2025, month: 6, day: 11, isLeap: true },
    { year: 2026, month: 6, day: 11, isLeap: false },
  ]);

  // 農曆三十遇到只有 29 天的月份，改用廿九
  const thirtieth = getLunarBirthday("1984-02-01", "2026-12-31");
  expect(thirtieth.lunar).toMatchObject({ month: 12, day: 30 });
  for (const { date, isShortMonth } of thirtieth.upcoming) {
    expect(toLunarDate(date), date).toMatchObject({ month: 12, day: isShortMonth ? 29 : 30 });
    // 那個月的最後一天，隔天就是正月初一
    expect(toLunarDate(addDays(date, 1)), date).toMatchObject({ month: 1, day: 1 });
  }
  expect(new Set(thirtieth.upcoming.map(({ isShortMonth }) => isShortMonth)).size).toBe(2);
});

test("same_day_birthdays_are_found_year_by_year", () => {
  const getAges = (birthday: string) =>
    getLunarBirthday(birthday, "2026-12-31").sameDays.map(({ age }) => age);

  const { sameDays, lastYear } = getLunarBirthday("1995-08-17", "2026-12-31");
  expect(lastYear).toBe(2095);
  // 每一年都換算一次，不能漏掉
  const expected = Array.from({ length: 100 }, (_, index) => index + 1).filter((age) => {
    const { month, day, isLeap } = toLunarDate(`${1995 + age}-08-17`);
    return month === 7 && day === 22 && !isLeap;
  });
  expect(sameDays.map(({ age }) => age)).toEqual(expected);
  expect(expected).toEqual([19, 65, 76, 95]);
  expect(sameDays[0]).toEqual({ date: "2014-08-17", age: 19, isShortMonth: false });
  // 三十日出生：2049 年那天是廿九，要標明
  expect(getLunarBirthday("1984-02-01", "2026-12-31").sameDays[0]).toEqual({
    date: "2049-02-01",
    age: 65,
    isShortMonth: true,
  });
  // 有人到 100 歲都不會
  expect(getAges("1944-07-20")).toEqual([]);
  // 只有閏年才有 2 月 29 日
  for (const { date } of getLunarBirthday("1960-02-29", "2026-12-31").sameDays) {
    expect(date).toMatch(/^\d{4}-02-29$/);
    expect(Number(date.slice(0, 4)) % 4).toBe(0);
  }
  // 資料只到 2100 年
  expect(getLunarBirthday("2020-08-17", "2026-12-31").lastYear).toBe(2100);
});

test("nineteenth_birthday_matches_for_57_percent", () => {
  // 常見問題裡的數字：1940 到 2000 年出生的人；每 11 天取一天，全部計算是 56.7%
  let total = 0;
  let matches = 0;
  for (let date = "1940-01-01"; date <= "2000-12-31"; date = addDays(date, 11)) {
    total += 1;
    if (getLunarBirthday(date, "2026-12-31").sameDays.some(({ age }) => age === 19)) matches += 1;
  }
  expect(matches / total).toBeGreaterThan(0.555);
  expect(matches / total).toBeLessThan(0.585);
});
