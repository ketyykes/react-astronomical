import { expect, test } from "vite-plus/test";

import { getMilkyWayNights, MIN_MINUTES } from "@/lib/astronomy/milky-way";
import { resolveCity } from "@/lib/cities";
import { formatTime } from "@/lib/format-time";

// 常見問題與觀賞方法裡「依本站計算」的數字；改了判斷標準時文字也要跟著改
test("faq_numbers_match_calculation", () => {
  for (const id of ["taipei", "kaohsiung"]) {
    const city = resolveCity(id);
    for (const year of [2027, 2028, 2029]) {
      const label = `${id} ${year}`;
      // 先不管月光，只看季節
      const season = getMilkyWayNights(`${year}-01-01`, 365, city).filter(({ darkCore }) =>
        darkCore.some(({ start, end }) => end - start >= MIN_MINUTES * 60_000),
      );
      const getStart = (date: string) => {
        const night = season.find((item) => item.date === `${year}-${date}`)!;
        return formatTime(new Date(night.darkCore[0].start), "en", city.timeZone);
      };
      const getEnd = (date: string) => {
        const night = season.find((item) => item.date === `${year}-${date}`)!;
        return formatTime(new Date(night.darkCore[0].end), "en", city.timeZone);
      };

      // 2 月初到 11 月初
      expect(season[0].date.slice(5) >= "01-30" && season[0].date.slice(5) <= "02-05", label).toBe(
        true,
      );
      const last = season.at(-1)!.date.slice(5);
      expect(last >= "11-01" && last <= "11-05", label).toBe(true);
      // 2 月清晨 4 點左右、4 月大約半夜（前後一小時多）升到 10 度，9 月半夜前落下
      expect(getStart("02-15"), label).toMatch(/^0[34]:/);
      expect(getStart("04-15"), label).toMatch(/^(23:[45]|00:)/);
      expect(getStart("04-01"), label).toMatch(/^0(0:|1:[01])/);
      expect(getStart("04-30"), label).toMatch(/^(22:[45]|23:)/);
      expect(getEnd("09-01"), label).toMatch(/^23:/);
      // 6 月中最久，7 個多小時
      const longest = season.reduce((best, night) =>
        night.darkCore[0].end - night.darkCore[0].start >
        best.darkCore[0].end - best.darkCore[0].start
          ? night
          : best,
      );
      expect(longest.date, label).toMatch(/-06-1\d$/);
      const hours = (longest.darkCore[0].end - longest.darkCore[0].start) / 3_600_000;
      expect(Math.floor(hours), label).toBe(7);
    }
  }
  const getHighest = (id: string) =>
    Math.max(
      ...getMilkyWayNights("2027-01-01", 365, resolveCity(id)).map(
        ({ best }) => best?.altitude ?? 0,
      ),
    );
  expect(Math.round(getHighest("taipei"))).toBe(36);
  expect(Math.round(getHighest("sydney"))).toBe(85);
});
