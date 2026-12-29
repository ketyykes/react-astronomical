import { Body, Equator, Horizon, Observer } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { getPlanetNight } from "@/lib/astronomy/planets.server";
import { getSkyChart } from "@/lib/astronomy/sky-chart.server";
import { getLatestNoon, getTonight } from "@/lib/astronomy/tonight.server";
import { CITIES, resolveCity } from "@/lib/cities";

const MINUTE = 60_000;
const taipei = resolveCity("taipei");
const taipeiEvening = new Date("2026-12-28T20:00:00+08:00");

function formatTaipeiDate(date: Date | null) {
  return date?.toLocaleDateString("en-CA", { timeZone: "Asia/Taipei" });
}

describe("觀測夜的界定", () => {
  test("evening_visit_uses_current_night", () => {
    const tonight = getTonight(taipeiEvening, taipei);

    expect(formatTaipeiDate(tonight.sunset)).toBe("2026-12-28");
    expect(formatTaipeiDate(tonight.sunrise)).toBe("2026-12-29");
  });

  test("after_midnight_visit_stays_in_same_night", () => {
    const evening = getTonight(taipeiEvening, taipei);
    const afterMidnight = getTonight(new Date("2026-12-29T02:00:00+08:00"), taipei);

    expect(formatTaipeiDate(afterMidnight.sunset)).toBe("2026-12-28");
    expect(formatTaipeiDate(afterMidnight.sunrise)).toBe("2026-12-29");
    // 月相以造訪時刻計算，其餘內容應與傍晚造訪完全相同
    expect({ ...afterMidnight, moon: null }).toEqual({ ...evening, moon: null });
    expect(afterMidnight.moon.moonrise).toEqual(evening.moon.moonrise);
    expect(afterMidnight.moon.moonset).toEqual(evening.moon.moonset);
  });

  test("morning_visit_uses_upcoming_night", () => {
    const morning = new Date("2026-12-29T09:00:00+08:00");
    const { sunset, sunrise } = getTonight(morning, taipei);
    const { time } = getSkyChart(morning, taipei);

    expect(formatTaipeiDate(sunset)).toBe("2026-12-29");
    expect(formatTaipeiDate(sunrise)).toBe("2026-12-30");
    expect(time.getTime()).toBeGreaterThan(sunset!.getTime());
    expect(time.getTime()).toBeLessThan(sunrise!.getTime());
  });

  test("visit_just_before_sunrise_stays_in_same_night", () => {
    // 太陽已高於地平線下 6 度，但尚未日出
    const dawn = new Date("2026-12-29T06:25:00+08:00");
    const { sunset, sunrise } = getTonight(dawn, taipei);
    const { time, isLive } = getSkyChart(dawn, taipei);

    expect(formatTaipeiDate(sunset)).toBe("2026-12-28");
    expect(formatTaipeiDate(sunrise)).toBe("2026-12-29");
    expect(isLive).toBe(false);
    expect(time.getTime()).toBeGreaterThan(sunset!.getTime());
    expect(time.getTime()).toBeLessThan(sunrise!.getTime());
  });

  test.each([
    // 紐約 3/14 凌晨進入日光節約時間，前一天正午仍是 UTC-5
    ["new-york", "2027-03-14T13:00:00Z", "2027-03-13T17:00:00Z"],
    ["new-york", "2027-03-14T17:00:00Z", "2027-03-14T16:00:00Z"],
    // 雪梨 4/4 凌晨結束日光節約時間，前一天正午仍是 UTC+11
    ["sydney", "2027-04-04T01:00:00Z", "2027-04-03T01:00:00Z"],
    ["sydney", "2027-04-04T03:00:00Z", "2027-04-04T02:00:00Z"],
    // 剛好正午即進入新的觀測夜；跨年的凌晨屬於前一年的最後一夜
    ["taipei", "2026-12-28T04:00:00Z", "2026-12-28T04:00:00Z"],
    ["taipei", "2026-12-31T18:00:00Z", "2026-12-31T04:00:00Z"],
  ])("night_starts_at_latest_local_noon %s %s", (cityId, now, expected) => {
    expect(getLatestNoon(new Date(now), resolveCity(cityId))).toEqual(new Date(expected));
  });
});

describe("日月時刻與月相", () => {
  test("taipei_sunset_matches_reference", () => {
    const { sunset } = getTonight(taipeiEvening, taipei);
    const reference = new Date("2026-12-28T09:13:00Z");

    expect(sunset).not.toBeNull();
    expect(Math.abs(sunset!.getTime() - reference.getTime())).toBeLessThanOrEqual(2 * MINUTE);
  });

  test("london_midsummer_has_no_astronomical_night", () => {
    const tonight = getTonight(new Date("2027-06-21T22:00:00+01:00"), resolveCity("london"));

    expect(tonight.duskEnd).toBeNull();
    expect(tonight.dawnStart).toBeNull();
    expect(tonight.sunset).not.toBeNull();
    expect(tonight.sunrise).not.toBeNull();
  });

  test("full_moon_is_named_and_fully_lit", () => {
    const { moon } = getTonight(new Date("2027-01-22T12:18:00Z"), taipei);

    expect(moon.phase).toBe("full");
    expect(moon.illumination).toBeGreaterThan(0.99);
  });
});

test("tonight_times_are_whole_minutes", () => {
  // 17:13:34 與隔天 06:38:01，四捨五入到分，與美國海軍天文台相同
  const { sunset, sunrise } = getTonight(new Date("2026-12-29T20:00:00+08:00"), taipei);
  expect(sunset).toEqual(new Date("2026-12-29T17:14:00+08:00"));
  expect(sunrise).toEqual(new Date("2026-12-30T06:38:00+08:00"));

  for (const city of CITIES) {
    for (const date of ["2027-01-15", "2027-04-10", "2027-07-20", "2027-10-05"]) {
      const now = new Date(`${date}T12:00:00Z`);
      const { moon, planets: _, ...sun } = getTonight(now, city);
      const night = getPlanetNight(now, city);
      const times = [
        ...Object.values(sun),
        moon.moonrise,
        moon.moonset,
        night.sunset,
        night.darkStart,
        night.darkEnd,
        ...night.planets.flatMap((planet) =>
          planet.isVisible ? [planet.start, planet.end, planet.bestTime] : [],
        ),
      ];
      for (const time of times) {
        expect(time === null || time.getTime() % MINUTE === 0, `${city.id} ${date}`).toBe(true);
      }
    }
  }
});

describe("今晚可見的行星", () => {
  test("lists_planets_visible_from_taipei", () => {
    const { planets, sunset, sunrise } = getTonight(taipeiEvening, taipei);

    expect(planets.map((planet) => planet.id)).toEqual(
      expect.arrayContaining(["venus", "mars", "jupiter"]),
    );
    for (const planet of planets) {
      expect(planet.altitude).toBeGreaterThanOrEqual(10);
      expect(planet.bestTime.getTime()).toBeGreaterThan(sunset!.getTime());
      expect(planet.bestTime.getTime()).toBeLessThan(sunrise!.getTime());
    }
    const bestTimes = planets.map((planet) => planet.bestTime.getTime());
    expect(bestTimes).toEqual([...bestTimes].sort((a, b) => a - b));
  });

  test("brief_planets_are_hidden", () => {
    // 金星在天色夠暗後還有 10 度以上的時間，另外計算是 11 月 8 日 4.66 分鐘、隔天 5.84 分鐘
    const getIds = (date: string) =>
      getTonight(new Date(`${date}T12:00:00+08:00`), taipei).planets.map(({ id }) => id);

    expect(getIds("2027-11-08")).not.toContain("venus");
    expect(getIds("2027-11-09")).toContain("venus");
  });

  test("excludes_planets_below_ten_degrees", () => {
    const { planets, sunset, sunrise } = getTonight(taipeiEvening, taipei);
    const listed = planets.map((planet) => planet.id);
    const bodies = {
      mercury: Body.Mercury,
      venus: Body.Venus,
      mars: Body.Mars,
      jupiter: Body.Jupiter,
      saturn: Body.Saturn,
    };
    const observer = new Observer(taipei.latitude, taipei.longitude, 0);
    function altitudeOf(body: Body, date: Date) {
      const { ra, dec } = Equator(body, date, observer, true, true);
      return Horizon(date, observer, ra, dec).altitude;
    }

    // 以較密的間隔獨立取樣，重新找出整晚的最大仰角
    const darkTimes: Date[] = [];
    for (let time = sunset!.getTime(); time <= sunrise!.getTime(); time += 2 * MINUTE) {
      const date = new Date(time);
      if (altitudeOf(Body.Sun, date) < -6) {
        darkTimes.push(date);
      }
    }
    const belowTenDegrees = Object.entries(bodies)
      .filter(([, body]) => Math.max(...darkTimes.map((date) => altitudeOf(body, date))) < 10)
      .map(([id]) => id);

    // 確認這一晚真的有需要排除的行星，避免測試空轉
    expect(belowTenDegrees).toContain("mercury");
    expect(Object.keys(bodies).filter((id) => !listed.includes(id as never))).toEqual(
      belowTenDegrees,
    );
  });
});
