import { expect, test } from "vite-plus/test";

import { addDays, FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";

import { getLunarFestival, toLunarDate } from "./lunar-calendar";

/** 例如 1/1、閏5/14 */
function format(date: string): string {
  const { month, day, isLeap } = toLunarDate(date);
  return `${isLeap ? "閏" : ""}${month}/${day}`;
}

test("lunar_dates_match_observatory", () => {
  // 香港天文台公曆與農曆日期對照表（1901 到 2100 年）
  const references: Record<string, string> = {
    "1901-02-19": "1/1",
    // 1920 年以前的三個月首，依現在的算法會差一天
    "1914-11-17": "10/1",
    "1916-02-03": "1/1",
    "1920-11-10": "10/1",
    "1949-01-29": "1/1",
    "1984-11-23": "閏10/1",
    "1984-12-22": "11/1",
    "2000-02-05": "1/1",
    "2004-03-21": "閏2/1",
    "2012-05-21": "閏4/1",
    "2014-10-24": "閏9/1",
    "2020-05-23": "閏4/1",
    "2023-03-22": "閏2/1",
    "2025-07-25": "閏6/1",
    "2026-02-17": "1/1",
    "2026-09-25": "8/15",
    "2027-02-05": "12/29",
    "2027-02-06": "1/1",
    "2027-02-20": "1/15",
    "2027-09-15": "8/15",
    "2028-01-26": "1/1",
    "2028-06-22": "5/30",
    "2028-06-23": "閏5/1",
    "2028-07-06": "閏5/14",
    "2028-07-22": "6/1",
    "2028-10-03": "8/15",
    "2031-04-22": "閏3/1",
    // 2033 年 8 月到隔年春天有好幾個月沒有中氣，閏月在十一月之後
    "2033-08-25": "8/1",
    "2033-12-22": "閏11/1",
    "2034-02-19": "1/1",
    "2050-01-23": "1/1",
    // 朔離午夜不到 1 分鐘
    "2057-09-28": "9/1",
    "2097-08-07": "7/1",
    "2100-02-09": "1/1",
    "2100-12-31": "12/1",
  };
  for (const [date, expected] of Object.entries(references)) {
    expect(format(date), date).toBe(expected);
  }
});

test("lunar_months_are_continuous", () => {
  // 每個月 29 或 30 天，換月時從初一開始，一年 12 或 13 個月
  let previous = toLunarDate(FIRST_DATE);
  let monthsInYear = 0;
  for (let date = addDays(FIRST_DATE, 1); date <= LAST_DATE; date = addDays(date, 1)) {
    const current = toLunarDate(date);
    if (current.day !== 1) {
      expect(current, date).toEqual({ ...previous, day: previous.day + 1 });
    } else {
      expect([29, 30], date).toContain(previous.day);
      monthsInYear += 1;
      if (current.month === 1 && !current.isLeap) {
        expect(current.year, date).toBe(previous.year + 1);
        // 正月初一在 1 月 21 日到 2 月 21 日之間
        expect(date.slice(5) >= "01-21" && date.slice(5) <= "02-21", date).toBe(true);
        if (previous.year > 1899) expect([12, 13], date).toContain(monthsInYear);
        monthsInYear = 0;
      } else if (current.isLeap) {
        expect(current.month, date).toBe(previous.month);
      } else {
        expect(current.month, date).toBe(previous.month + 1);
      }
    }
    previous = current;
  }
});

test("festivals_follow_the_lunar_calendar", () => {
  const getFestival = (date: string) => getLunarFestival(toLunarDate(date));
  expect(getFestival("2027-02-06")).toBe("newYear");
  expect(getFestival("2027-02-20")).toBe("lantern");
  expect(getFestival("2027-09-15")).toBe("midAutumn");
  expect(getFestival("2027-09-16")).toBeNull();
  // 1995 年有閏八月，中秋只在第一個八月
  expect(getFestival("1995-09-09")).toBe("midAutumn");
  expect(format("1995-10-09")).toBe("閏8/15");
  expect(getFestival("1995-10-09")).toBeNull();
});
