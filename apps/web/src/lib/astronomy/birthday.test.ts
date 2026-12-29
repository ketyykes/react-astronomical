import { Body, Equator, Horizon, Observer } from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { getBirthdayError } from "@/lib/astronomy/birthday";
import { BIRTHDAY_STARS } from "@/lib/astronomy/birthday-stars";
import { getBirthdaySky } from "@/lib/astronomy/birthday.server";
import { CITIES, type City, resolveCity } from "@/lib/cities";
import { formatTime, getLocalDate } from "@/lib/format-time";

const now = new Date("2026-12-28T12:00:00+08:00");
const taipei = resolveCity("taipei");
const london = resolveCity("london");

function getSunAltitude(date: Date, city: City): number {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const { ra, dec } = Equator(Body.Sun, date, observer, true, true);
  return Horizon(date, observer, ra, dec).altitude;
}

describe("生日輸入", () => {
  test("birthday_is_validated_in_city_time", () => {
    const getError = (value: string) => getBirthdayError(value, taipei, now);

    expect(getError("1995-08-17")).toBeNull();
    expect(getError("2000-02-29")).toBeNull();
    expect(getError("1900-01-01")).toBeNull();
    expect(getError("2026-12-28")).toBeNull();
    for (const value of ["", "abc", "1995-8-17", "1995-08-17T00:00", "11995-08-17"]) {
      expect(getError(value)).toBe("malformed");
    }
    for (const value of ["1995-02-30", "1900-02-29", "1995-13-01", "1995-00-10"]) {
      expect(getError(value)).toBe("nonexistent");
    }
    expect(getError("1899-12-31")).toBe("tooEarly");
    expect(getError("2026-12-29")).toBe("future");

    // 同一時刻雪梨已是 12 月 29 日，洛杉磯仍是 12 月 28 日
    const acrossDateLine = new Date("2026-12-28T14:00:00Z");
    expect(getBirthdayError("2026-12-29", resolveCity("sydney"), acrossDateLine)).toBeNull();
    expect(getBirthdayError("2026-12-29", resolveCity("los-angeles"), acrossDateLine)).toBe(
      "future",
    );
  });
});

describe("出生那晚的星空", () => {
  test("birth_night_uses_nine_pm_or_darkness", () => {
    const sky = getBirthdaySky("1995-08-17", taipei, now);
    expect(sky.chart.time).toEqual(new Date("1995-08-17T21:00:00+08:00"));
    expect(sky.isTwilightAllNight).toBe(false);
    // 下弦月在 14 小時後（8 月 18 日 03:04 UTC），被照亮的部分略多於一半
    expect(sky.moon.phase).toBe("waningGibbous");
    expect(sky.moon.illumination).toBeGreaterThan(0.5);
    expect(sky.moon.illumination).toBeLessThan(0.6);
    expect(sky.planets.map(({ id }) => id)).toEqual(["mars", "jupiter", "saturn"]);

    // 台灣在這些日期的時鐘比標準時間快一小時（1945 年為日治時期的時區，其餘為日光節約時間）
    for (const date of ["1945-08-15", "1946-07-01", "1952-03-01", "1975-09-30", "1979-07-01"]) {
      expect(getBirthdaySky(date, taipei, now).chart.time).toEqual(
        new Date(`${date}T21:00:00+09:00`),
      );
    }

    // 各地最早的日期、時區轉換日、閏日與換日線附近的城市
    for (const [cityId, date] of [
      ["taipei", "1900-01-01"],
      ["singapore", "1900-01-01"],
      ["hong-kong", "1900-01-01"],
      ["sydney", "1900-01-01"],
      ["los-angeles", "1900-01-01"],
      ["taipei", "2000-02-29"],
      ["sydney", "2026-10-04"],
      ["new-york", "2026-11-01"],
      ["taipei", "2026-12-28"],
    ]) {
      const city = resolveCity(cityId);
      const { time } = getBirthdaySky(date, city, now).chart;
      expect(getLocalDate(time, city.timeZone)).toBe(date);
      expect(formatTime(time, "zh-TW", city.timeZone)).toBe("21:00");
    }

    const midsummer = getBirthdaySky("1995-06-21", london, now);
    const { time } = midsummer.chart;
    expect(getLocalDate(time, london.timeZone)).toBe("1995-06-21");
    expect(time.getTime()).toBeGreaterThan(Date.parse("1995-06-21T21:00:00+01:00"));
    expect(getSunAltitude(time, london)).toBeLessThan(-6);
    // 剛天黑就取，不會拖到深夜
    expect(getSunAltitude(time, london)).toBeGreaterThan(-6.5);
    expect(midsummer.isTwilightAllNight).toBe(true);
    expect(getBirthdaySky("1995-12-21", london, now).isTwilightAllNight).toBe(false);
  });

  test("birth_night_skips_brief_planets", () => {
    // 另外計算：水星那晚在天色夠暗後，只有 3.71 分鐘還在 10 度以上
    const { planets } = getBirthdaySky("1995-01-14", taipei, now);
    expect(planets.map(({ id }) => id)).not.toContain("mercury");
  });

  test("birth_sun_constellation_uses_real_boundaries", () => {
    const getConstellation = (date: string) => getBirthdaySky(date, taipei, now).sunConstellation;

    expect(getConstellation("1995-12-05")).toBe("oph");
    expect(getConstellation("1995-08-17")).toBe("leo");
    // 占星的獅子座從 7 月 23 日開始，實際上太陽還在巨蟹座
    expect(getConstellation("1995-07-25")).toBe("cnc");
  });
});

describe("行星上的年齡", () => {
  test("planet_ages_follow_orbital_periods", () => {
    const { daysSinceBirth, planetAges } = getBirthdaySky("1994-12-28", taipei, now);
    const getPlanetAge = (id: string) => planetAges.find((planet) => planet.id === id)!;

    expect(daysSinceBirth).toBe(11_688);
    expect(planetAges.map(({ id }) => id)).toEqual([
      "mercury",
      "venus",
      "mars",
      "jupiter",
      "saturn",
      "uranus",
      "neptune",
    ]);
    expect(getPlanetAge("mars").years).toBeCloseTo(17.0, 1);
    expect(getPlanetAge("jupiter").years).toBeCloseTo(2.7, 1);
    // 滿 18 個火星年是出生後第 12,365.64 天
    expect(getPlanetAge("mars").nextBirthday).toBe("2028-11-05");

    // 剛出生
    const newborn = getBirthdaySky("2026-12-28", taipei, now);
    expect(newborn.daysSinceBirth).toBe(0);
    expect(newborn.planetAges.every(({ years }) => years === 0)).toBe(true);

    for (const date of ["1900-01-01", "2000-02-29", "2026-12-27", "2026-12-28"]) {
      const sky = getBirthdaySky(date, taipei, now);
      for (const { nextBirthday } of sky.planetAges) {
        expect(nextBirthday > "2026-12-28").toBe(true);
      }
    }

    // 剛好在下一次生日那天滿歲，前一天還沒滿
    const getMarsYears = (day: string) =>
      getBirthdaySky("1994-12-28", taipei, new Date(`${day}T12:00:00+08:00`)).planetAges[2].years;
    expect(getMarsYears("2028-11-04")).toBeLessThan(18);
    expect(getMarsYears("2028-11-05")).toBeGreaterThanOrEqual(18);
  });
});

describe("生日星", () => {
  test("birthday_star_is_nearest_below_age", () => {
    const singapore = resolveCity("singapore");
    const getStar = (date: string, city = singapore) => getBirthdaySky(date, city, now).star;

    // 26 歲：織女星的光出發時約 1 歲
    const vega = getStar("2000-12-28", taipei);
    expect(vega).toMatchObject({ status: "arrived", id: "vega", departureYear: 2001 });
    expect(vega.distanceLightYears).toBeCloseTo(25, 0);
    expect(vega.status === "arrived" && vega.ageAtDeparture).toBeCloseTo(1, 0);

    // 2 歲：南門二的光還沒走完
    const alphaCentauri = getStar("2024-12-28");
    expect(alphaCentauri).toMatchObject({ status: "traveling", id: "alpha-centauri" });
    expect(alphaCentauri.distanceLightYears).toBeCloseTo(4.3, 1);
    expect(alphaCentauri.status === "traveling" && alphaCentauri.yearsRemaining).toBeCloseTo(
      2.3,
      1,
    );

    for (let age = 0; age <= 120; age++) {
      const star = getStar(`${2026 - age}-12-28`);
      const ageYears = getBirthdaySky(`${2026 - age}-12-28`, singapore, now).ageYears;
      if (star.status === "arrived") {
        expect(star.distanceLightYears).toBeLessThanOrEqual(ageYears);
        expect(star.ageAtDeparture).toBeGreaterThanOrEqual(0);
      } else {
        expect(age).toBeLessThan(5);
        expect(star.yearsRemaining).toBeGreaterThan(0);
      }
    }
  });

  test("birthday_star_is_visible_from_city", () => {
    const starsById = new Map(BIRTHDAY_STARS.map((star) => [star.id, star]));

    for (const city of CITIES) {
      for (let age = 0; age <= 126; age += 3) {
        const { id } = getBirthdaySky(`${2026 - age}-12-28`, city, now).star;
        // 中天時的仰角
        const { declination } = starsById.get(id)!;
        expect(90 - Math.abs(city.latitude - declination)).toBeGreaterThanOrEqual(10);
      }
    }

    // 南門二在台北最高只有 4 度、在倫敦不會升起，改為天狼星
    for (const city of [taipei, london]) {
      expect(getBirthdaySky("2024-12-28", city, now).star).toMatchObject({
        status: "traveling",
        id: "sirius",
      });
    }
  });
});
