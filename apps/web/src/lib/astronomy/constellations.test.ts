import { statSync } from "node:fs";

import {
  Body,
  HorizonFromVector,
  MakeTime,
  Observer,
  RotateVector,
  Rotation_EQJ_HOR,
  SearchAltitude,
  Spherical,
  VectorFromSphere,
} from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import constellationData from "@/lib/astronomy/constellation-data.json";
import { CONSTELLATION_IDS } from "@/lib/astronomy/constellation-ids";
import {
  type Constellation,
  CONSTELLATIONS,
  getConstellation,
  getConstellationVisibilities,
  getConstellationVisibility,
} from "@/lib/astronomy/constellations.server";
import {
  getHorizontalPosition,
  getLatestNoon,
  getNightStart,
} from "@/lib/astronomy/tonight.server";
import { type City, type CityId, resolveCity } from "@/lib/cities";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const winterEvening = new Date("2026-12-28T12:00:00Z");

// IAU 公布的面積（平方度）
const IAU_AREAS = {
  hya: 1302.844,
  vir: 1294.428,
  uma: 1279.66,
  oct: 291.045,
  cep: 587.787,
  umi: 255.864,
  psc: 889.417,
  ser: 636.928,
  ori: 594.12,
  dra: 1082.952,
  sco: 496.783,
  lyr: 286.476,
  car: 494.184,
  equ: 71.641,
  cru: 68.447,
} as const;

function getVisibility(id: string, cityId: CityId, now = winterEvening) {
  return getConstellationVisibility(getConstellation(id)!, now, resolveCity(cityId));
}

// 不經過實作的時角公式，直接把 J2000 方向旋轉到地平座標
function getAltitude(
  { rightAscension, declination }: Pick<Constellation, "rightAscension" | "declination">,
  date: Date,
  city: City,
) {
  const time = MakeTime(date);
  const observer = new Observer(city.latitude, city.longitude, 0);
  const vector = VectorFromSphere(new Spherical(declination, rightAscension, 1), time);
  return HorizonFromVector(RotateVector(Rotation_EQJ_HOR(time, observer), vector), "").lat;
}

describe("星座資料", () => {
  test("constellation_data_is_complete", () => {
    expect(CONSTELLATIONS.map(({ id }) => id)).toEqual([...CONSTELLATION_IDS]);
    expect(new Set(CONSTELLATION_IDS).size).toBe(88);
    expect(new Set(CONSTELLATIONS.map(({ latinName }) => latinName)).size).toBe(88);

    for (const { id, latinName, stars } of CONSTELLATIONS) {
      expect(latinName, id).toMatch(/^[A-Z]/);
      expect(stars.length, id).toBeGreaterThanOrEqual(3);
      expect(stars.map(({ magnitude }) => magnitude)).toEqual(
        stars.map(({ magnitude }) => magnitude).sort((a, b) => a - b),
      );
      for (const star of stars) {
        // 希臘字母、拉丁字母或佛氏編號
        expect(star.designation, star.id).toMatch(/^([α-ω][¹²³⁴⁵⁶⁷⁸⁹]?|[a-zA-Z]|\d+)$/);
        expect(star.magnitude, star.id).toBeLessThanOrEqual(5.5);
        expect(star.distanceLightYears ?? 100, star.id).toBeGreaterThan(4);
        expect(star.distanceLightYears ?? 100, star.id).toBeLessThan(1000);
      }
    }
    const starIds = CONSTELLATIONS.flatMap(({ stars }) => stars.map(({ id }) => id));
    expect(new Set(starIds).size).toBe(starIds.length);

    for (const { id, lines, boundaries } of constellationData.constellations) {
      expect(lines.length, id).toBeGreaterThan(0);
      // 巨蛇座被蛇夫座分成兩塊
      expect(boundaries.length, id).toBe(id === "ser" ? 2 : 1);
    }
  });

  test("constellation_areas_match_iau", () => {
    const byArea = [...CONSTELLATIONS].sort((a, b) => b.areaSquareDegrees - a.areaSquareDegrees);
    const total = byArea.reduce((sum, { areaSquareDegrees }) => sum + areaSquareDegrees, 0);

    expect(Math.abs(total - 41_252.96)).toBeLessThan(0.5);
    expect(byArea[0].id).toBe("hya");
    expect(byArea.at(-1)?.id).toBe("cru");
    for (const [id, area] of Object.entries(IAU_AREAS)) {
      expect(Math.abs(getConstellation(id)!.areaSquareDegrees - area), id).toBeLessThan(0.05);
    }
  });

  test("constellation_origins_split_ptolemy_and_modern", () => {
    const count = (type: string) =>
      CONSTELLATIONS.filter(({ origin }) => origin.type === type).length;

    // 南船座是托勒密 48 星座之一，後來拆成船底、船尾與船帆座
    expect(count("ptolemaic")).toBe(47);
    expect(count("argo")).toBe(3);
    expect(count("modern")).toBe(38);
    expect(getConstellation("car")!.origin).toEqual({
      type: "argo",
      creator: "lacaille",
      year: 1756,
    });
  });

  test("constellation_names_follow_iau", () => {
    const getStar = (id: string, designation: string) =>
      getConstellation(id)!.stars.find((star) => star.designation === designation);

    // 來源檔寫成 Corona Austrina
    expect(getConstellation("cra")!.latinName).toBe("Corona Australis");
    // 2025 至 2026 年核准的星名；代稱只用英文字母與連字號
    expect(getStar("lup", "α")).toMatchObject({ id: "uridim", name: "Uridim" });
    expect(getStar("cas", "γ")).toMatchObject({ id: "tiansi", name: "Tiansi" });
    expect(getStar("her", "π")).toMatchObject({ id: "nuchuang", name: "Nüchuang" });
    for (const { stars } of CONSTELLATIONS) {
      for (const { id } of stars) {
        expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
      }
    }
    // 盾牌座採命名的年份，與同一位創立者的其他星座不同
    expect(getConstellation("sct")!.origin).toMatchObject({ creator: "hevelius", year: 1684 });
    expect(getConstellation("lyn")!.origin).toMatchObject({ creator: "hevelius", year: 1690 });
  });

  test("constellation_data_stays_small", () => {
    const { size } = statSync(new URL("./constellation-data.json", import.meta.url));

    expect(size).toBeLessThanOrEqual(150 * 1024);
  });

  test("unknown_constellation_is_null", () => {
    expect(getConstellation("xyz")).toBeNull();
    expect(getConstellation("ORI")).toBeNull();
  });
});

describe("可見時間", () => {
  test("best_months_match_known_constellations", () => {
    const orion = getVisibility("ori", "taipei");
    expect(orion.bestMonths).toEqual([1, 2]);
    expect(orion.culmination.azimuth).toBe(180);
    expect(orion.culmination.altitude).toBeGreaterThan(60);
    expect(orion.culmination.altitude).toBeLessThan(75);
    expect(getVisibility("sco", "taipei").bestMonths).toEqual([7, 8]);

    // 南半球往北看
    const fromSydney = getVisibility("ori", "sydney");
    expect(fromSydney.culmination.azimuth).toBe(0);
    expect(fromSydney.culmination.altitude).toBeCloseTo(50.4, 0);
    // 天頂以北的星座在北半球也往北看
    expect(getVisibility("cas", "taipei").culmination.azimuth).toBe(0);
  });

  test("best_month_has_highest_position_at_nine", () => {
    // 這兩個城市全年晚上 9 點都已天黑，也沒有日光節約時間
    for (const cityId of ["taipei", "singapore"] as const) {
      const city = resolveCity(cityId);
      for (const constellation of CONSTELLATIONS) {
        const visibility = getConstellationVisibility(constellation, winterEvening, city);
        if (visibility.status !== "visible") continue;

        const altitudes = Array.from({ length: 12 }, (_, month) =>
          getAltitude(constellation, new Date(Date.UTC(2026, month, 15, 13)), city),
        );
        const highest = altitudes.indexOf(Math.max(...altitudes)) + 1;
        expect(visibility.bestMonths, constellation.id).toContain(highest);
        expect(visibility.bestMonths).toContain(visibility.bestMonth);
      }
    }
  });

  test("best_months_follow_local_clock", () => {
    // 日光節約時間讓時鐘快一小時，9 點的星空等於標準時間的 8 點；倫敦夏季 9 點天還亮，改用剛天黑時
    for (const cityId of ["london", "new-york", "sydney", "los-angeles"] as const) {
      const city = resolveCity(cityId);
      const observer = new Observer(city.latitude, city.longitude, 0);
      for (const constellation of CONSTELLATIONS) {
        const { status, bestMonths } = getConstellationVisibility(
          constellation,
          winterEvening,
          city,
        );
        if (status !== "visible") continue;

        expect(bestMonths.length, constellation.id).toBeGreaterThan(0);
        for (const month of bestMonths) {
          const noon = getLatestNoon(new Date(Date.UTC(2026, month - 1, 15, 23)), city);
          const nine = new Date(noon.getTime() + 9 * HOUR);
          const dark = SearchAltitude(Body.Sun, observer, -1, noon, 1, -12)!.date;
          const time = nine > dark ? nine : dark;
          // 前後兩小時內會經過最高點；每 10 分鐘取樣，通過天頂附近時最多差 0.6 度
          const peak = Math.max(
            ...Array.from({ length: 25 }, (_, step) =>
              getAltitude(
                constellation,
                new Date(time.getTime() + (step - 12) * 10 * MINUTE),
                city,
              ),
            ),
          );
          expect(
            getVisibility(constellation.id, cityId).culmination.altitude - peak,
            `${cityId} ${constellation.id} ${month}`,
          ).toBeLessThan(0.8);
        }
      }
    }
  });

  test("hidden_constellations_are_reported", () => {
    const fromLondon = getVisibility("cru", "london");
    expect(fromLondon).toMatchObject({ status: "hidden", bestMonths: [], tonight: null });
    expect(fromLondon.culmination.altitude).toBeLessThan(0);
    // 要到北緯 20 度以南才升得到 10 度
    expect(fromLondon.visibleLatitudes.north).toBeCloseTo(19.9, 0);
    expect(fromLondon.visibleLatitudes.south).toBe(-90);

    // 在台北會升到地平線上，但最高只有約 5 度
    const fromTaipei = getVisibility("cru", "taipei");
    expect(fromTaipei.status).toBe("hidden");
    expect(fromTaipei.culmination.altitude).toBeGreaterThan(0);
    expect(fromTaipei.culmination.altitude).toBeLessThan(10);

    expect(getVisibility("cru", "singapore").status).toBe("visible");
    expect(getVisibility("cru", "sydney").status).toBe("visible");
    expect(getVisibility("umi", "sydney").status).toBe("hidden");
    // 船底座的中心太低，但老人星看得到
    expect(getVisibility("car", "taipei").status).toBe("partial");
  });

  test("partial_constellations_use_brightest_visible_star", () => {
    const taipei = resolveCity("taipei");
    const carina = getVisibility("car", "taipei");
    const canopus = getConstellation("car")!.stars[0];

    // 只有老人星升得到 10 度
    expect(carina).toMatchObject({ status: "partial", visibleStarIds: ["canopus"], bestMonth: 2 });
    expect(carina.bestMonths.length).toBeGreaterThan(0);
    for (const month of carina.bestMonths) {
      const ninePm = new Date(Date.UTC(2026, month - 1, 15, 13));
      expect(getAltitude(canopus, ninePm, taipei)).toBeGreaterThan(10);
    }
    expect(carina.tonight!.altitude).toBeCloseTo(
      getAltitude(canopus, carina.tonight!.bestTime, taipei),
      1,
    );
    // 最高位置仍是星座中心的
    expect(carina.culmination.altitude).toBeLessThan(10);

    expect(getVisibility("cru", "taipei").visibleStarIds).toEqual([]);
    expect(getVisibility("ori", "taipei").visibleStarIds).toHaveLength(8);
    for (const cityId of ["taipei", "kaohsiung", "singapore", "sydney", "london"] as const) {
      for (const visibility of getConstellationVisibilities(winterEvening, resolveCity(cityId))) {
        const { id, status, visibleStarIds, bestMonths, bestMonth, nextMonth } = visibility;
        if (status !== "partial") continue;

        expect(visibleStarIds.length, id).toBeGreaterThan(0);
        expect(bestMonths, id).toContain(bestMonth);
        expect(bestMonths, id).toContain(nextMonth);
      }
    }
  });

  test("circumpolar_constellations_never_get_low", () => {
    const getCircumpolar = (cityId: CityId) =>
      getConstellationVisibilities(winterEvening, resolveCity(cityId))
        .filter(({ isCircumpolar }) => isCircumpolar)
        .map(({ id }) => id);

    expect(getCircumpolar("london")).toEqual(
      expect.arrayContaining(["cam", "cas", "cep", "dra", "uma", "umi"]),
    );
    expect(getCircumpolar("taipei")).toEqual(["umi"]);
    expect(getCircumpolar("singapore")).toEqual([]);
    expect(getCircumpolar("sydney")).toContain("oct");
  });

  test("tonight_position_is_during_darkness", () => {
    for (const cityId of ["taipei", "sydney", "london"] as const) {
      const city = resolveCity(cityId);
      const observer = new Observer(city.latitude, city.longitude, 0);
      for (const now of [winterEvening, new Date("2026-06-20T03:00:00Z")]) {
        const nightStart = getNightStart(now, city);
        const start = SearchAltitude(Body.Sun, observer, -1, nightStart, 1, -12)!.date.getTime();
        const end = SearchAltitude(Body.Sun, observer, 1, nightStart, 1, -12)!.date.getTime();
        const visibilities = getConstellationVisibilities(now, city);
        let visibleCount = 0;

        for (const [index, { id, status, visibleStarIds, tonight }] of visibilities.entries()) {
          const constellation = CONSTELLATIONS[index];
          // 中心升不到 10 度時，以看得到的最亮恆星計算
          const target =
            status === "partial"
              ? constellation.stars.find((star) => star.id === visibleStarIds[0])!
              : constellation;
          const altitudes: number[] = [];
          for (let time = start; time <= end; time += 10 * MINUTE) {
            altitudes.push(getAltitude(target, new Date(time), city));
          }
          const highest = Math.max(...altitudes);

          if (!tonight) {
            expect(highest, `${cityId} ${id}`).toBeLessThan(10.05);
            continue;
          }
          visibleCount += 1;
          // 天黑的起訖四捨五入到分，最多差半分鐘
          expect(tonight.bestTime.getTime()).toBeGreaterThanOrEqual(start - MINUTE / 2);
          expect(tonight.bestTime.getTime()).toBeLessThanOrEqual(end + MINUTE / 2);
          const sun = getHorizontalPosition(Body.Sun, tonight.bestTime, observer);
          expect(sun.altitude).toBeLessThan(-11.85);
          expect(tonight.altitude).toBeGreaterThanOrEqual(10);
          expect(tonight.altitude, `${cityId} ${id}`).toBeGreaterThan(highest - 0.05);
          // 半分鐘最多移動 0.13 度
          expect(
            Math.abs(tonight.altitude - getAltitude(target, tonight.bestTime, city)),
          ).toBeLessThan(0.13);
        }
        expect(visibleCount).toBeGreaterThan(20);
      }
    }
  });

  test("next_month_follows_current_month", () => {
    const june = new Date("2026-06-20T03:00:00Z");
    const orion = getVisibility("ori", "taipei", june);

    // 六月的獵戶座與太陽在同一個方向
    expect(orion.tonight).toBeNull();
    expect(orion.nextMonth).toBe(1);
    expect(getVisibility("ori", "taipei", new Date("2027-01-10T12:00:00Z")).nextMonth).toBe(2);
    expect(getVisibility("sco", "taipei").nextMonth).toBe(7);
    expect(getVisibility("cru", "london").nextMonth).toBeNull();
  });
});
