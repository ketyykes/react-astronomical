import { expect, test } from "vite-plus/test";

import { CALENDAR_YEARS } from "@/lib/astronomy/year-events";

import { getSolarTerms, getSolarTermsOn } from "./solar-terms.server";

test("solar_terms_match_official_almanac", () => {
  // 中央氣象署 2027 年日曆資料表，台灣時間
  const official =
    "01-05 22:10,01-20 15:30,02-04 09:46,02-19 05:33,03-06 03:40,03-21 04:25,04-05 08:17,04-20 15:18,05-06 01:25,05-21 14:18,06-06 05:26,06-21 22:11,07-07 15:37,07-23 09:05,08-08 01:27,08-23 16:14,09-08 04:28,09-23 14:02,10-08 20:17,10-23 23:33,11-07 23:39,11-22 21:16,12-07 16:38,12-22 10:42".split(
      ",",
    );
  const terms = getSolarTerms(2027);
  expect(terms).toHaveLength(24);
  for (const [index, { id, time }] of terms.entries()) {
    const expected = Date.parse(`2027-${official[index].replace(" ", "T")}:00+08:00`);
    expect(Math.abs(time.getTime() - expected), id).toBeLessThanOrEqual(60_000);
  }
});

test("every_calendar_year_has_solar_terms", () => {
  for (const year of CALENDAR_YEARS) expect(getSolarTerms(year), `${year}`).toHaveLength(24);
});

test("current_and_next_term_follow_the_local_date", () => {
  const TAIPEI = "Asia/Taipei";
  // 冬至在前一年，下一個在隔年
  expect(getSolarTermsOn("2026-12-31", TAIPEI)).toMatchObject({
    current: { id: "winterSolstice", date: "2026-12-22" },
    next: { id: "minorCold", date: "2027-01-05" },
  });
  // 交節在晚上 10 點，那一整天都算
  expect(getSolarTermsOn("2027-01-05", TAIPEI)).toMatchObject({
    current: { id: "minorCold", date: "2027-01-05" },
    next: { id: "majorCold", date: "2027-01-20" },
  });
  // 同一個時刻，紐約是前一天
  expect(getSolarTermsOn("2027-02-03", "America/New_York")?.current).toMatchObject({
    id: "startOfSpring",
    date: "2027-02-03",
  });
  // 資料只有 2026 到 2035 年，缺前一個或下一個時不寫
  expect(getSolarTermsOn("2026-01-01", TAIPEI)).toBeNull();
  expect(getSolarTermsOn("2035-12-31", TAIPEI)).toBeNull();
  expect(getSolarTermsOn("1990-06-01", TAIPEI)).toBeNull();
});
