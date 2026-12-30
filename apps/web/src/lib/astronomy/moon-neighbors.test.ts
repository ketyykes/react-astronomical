import {
  AngleBetween,
  Body,
  Equator,
  EquatorFromVector,
  GeoVector,
  Horizon,
  Observer,
  RotateVector,
  Rotation_EQJ_EQD,
} from "astronomy-engine";
import { describe, expect, test } from "vite-plus/test";

import { CITIES, resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

import { getMoonApproaches, getMoonNeighbors } from "./moon-neighbors.server";
import { getMoonNight } from "./moon.server";
import { getPlanetNight } from "./planets.server";
import { getAfternoon, type NakedEyePlanet } from "./tonight.server";

const taipei = resolveCity("taipei");
const BODIES = {
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
};

// 臺北天文館 2027 年年鑑每月天象的行星合月（赤經相同）：台北時間，以及行星在月亮以北幾度
const ALMANAC: [NakedEyePlanet, string, number][] = [
  ["mercury", "2027-01-08T13:00", 0.49],
  ["jupiter", "2027-01-24T08:21", 1.49],
  ["mercury", "2027-02-08T11:37", 0.35],
  ["jupiter", "2027-02-20T13:44", 1.19],
  ["mars", "2027-02-21T07:50", 5.93],
  ["venus", "2027-03-05T02:58", 2.11],
  ["mercury", "2027-03-06T13:29", 1.22],
  ["jupiter", "2027-03-19T18:03", 0.94],
  ["mars", "2027-03-20T02:35", 4.26],
  ["venus", "2027-04-04T14:49", -3.3],
  ["jupiter", "2027-04-15T22:58", 0.99],
  ["mars", "2027-04-16T09:02", 3.26],
  ["mercury", "2027-05-07T14:23", -3.87],
  ["jupiter", "2027-05-13T06:46", 1.34],
  ["mars", "2027-05-14T03:35", 3.3],
  ["mercury", "2027-06-06T14:29", -2.72],
  ["jupiter", "2027-06-09T18:52", 1.87],
  ["mars", "2027-06-11T06:46", 3.95],
  ["venus", "2027-07-03T16:29", -3.51],
  ["jupiter", "2027-07-07T11:12", 2.46],
  ["mars", "2027-07-09T15:53", 4.73],
  ["mercury", "2027-08-01T23:47", -0.3],
  ["venus", "2027-08-02T13:49", 0.64],
  ["jupiter", "2027-08-04T06:36", 3.05],
  ["mars", "2027-08-07T05:14", 5.24],
  ["jupiter", "2027-09-01T03:22", 3.63],
  ["venus", "2027-09-01T14:24", 4.77],
  ["mercury", "2027-09-02T12:46", 4.5],
  ["mars", "2027-09-04T21:45", 5.19],
  ["jupiter", "2027-09-28T23:37", 4.23],
  ["mercury", "2027-10-02T08:28", 1.76],
  ["mars", "2027-10-03T16:58", 4.5],
  ["jupiter", "2027-10-26T17:32", 4.87],
  ["venus", "2027-10-31T15:57", 4.41],
  ["mars", "2027-11-01T14:53", 3.25],
  ["jupiter", "2027-11-23T07:54", 5.51],
  ["mercury", "2027-11-27T21:48", 5.14],
  ["mars", "2027-11-30T15:53", 1.55],
  ["venus", "2027-11-30T21:21", 0.87],
  ["mercury", "2027-12-29T00:57", -0.71],
  ["mars", "2027-12-29T20:11", -0.54],
  ["venus", "2027-12-31T09:55", -3.12],
];

const getSeparation = (planet: NakedEyePlanet, time: number) => {
  const toEquator = (body: Body) => {
    const date = new Date(time);
    const vector = RotateVector(Rotation_EQJ_EQD(date), GeoVector(body, date, true));
    return EquatorFromVector(vector);
  };
  const [moon, other] = [toEquator(Body.Moon), toEquator(BODIES[planet])];
  return { ra: (((other.ra - moon.ra) * 15 + 540) % 360) - 180, dec: other.dec - moon.dec };
};

describe("moon neighbors", () => {
  test("conjunctions_match_almanac", () => {
    for (const [planet, local, north] of ALMANAC) {
      const time = Date.parse(`${local}:00+08:00`);
      const { ra, dec } = getSeparation(planet, time);
      // 月亮每分鐘移動約 0.01 度
      expect(Math.abs(ra), `${planet} ${local}`).toBeLessThan(0.012);
      expect(Math.abs(dec - north), `${planet} ${local}`).toBeLessThan(0.02);
    }
  });

  test("neighbors_of_a_night", () => {
    // 2027 年 3 月 19 日，天黑後木星就在月亮上方
    const [jupiter, ...others] = getMoonNeighbors("2027-03-19", taipei);
    expect(jupiter).toMatchObject({ kind: "planet", id: "jupiter" });
    expect(jupiter.separation).toBeCloseTo(1.6, 0);
    expect(others.map(({ id }) => id)).toEqual(["mars", "regulus"]);
    // 由近到遠
    expect(others[0].separation).toBeLessThan(others[1].separation);

    // 清晨的金星
    const [venus] = getMoonNeighbors("2027-03-04", taipei);
    expect(venus.id).toBe("venus");
    expect(getLocalDate(venus.time, "Asia/Taipei")).toBe("2027-03-05");

    // 雪梨看到木星被月亮遮住
    expect(getMoonNeighbors("2027-03-19", resolveCity("sydney"))[0]).toMatchObject({
      id: "jupiter",
      side: null,
    });
    expect(jupiter.side).toBe("aboveLeft");

    // 天剛黑時只看得到兩分多鐘的水星不列，和行星頁的標準相同
    const isMercuryListed = getMoonNeighbors("2027-02-08", taipei).some(
      ({ id }) => id === "mercury",
    );
    expect(isMercuryListed).toBe(false);
    expect(getPlanetNight(getAfternoon("2027-02-08", taipei), taipei).planets[0]).toMatchObject({
      id: "mercury",
      isVisible: false,
    });
    // 月亮接近頭頂時，方向仍然正確
    const [saturn] = getMoonNeighbors("2033-10-14", taipei).filter(({ id }) => id === "saturn");
    expect(saturn.side).toBe("aboveLeft");

    // 附近沒有，或整晚看不到月亮
    expect(getMoonNeighbors("2027-03-14", taipei)).toEqual([]);
    expect(getMoonNight("2027-09-01", taipei).visibility.kind).toBe("none");
    expect(getMoonNeighbors("2027-09-01", taipei)).toEqual([]);
  });

  test("approaches_agree_with_each_night", () => {
    for (const city of CITIES) {
      const events = getMoonApproaches(
        new Date("2027-01-01T00:00:00Z"),
        new Date("2027-12-31T00:00:00Z"),
        city,
      );
      expect(events.length, city.id).toBeGreaterThan(15);
      expect(events.map(({ time }) => time.getTime())).toEqual(
        events.map(({ time }) => time.getTime()).sort((a, b) => a - b),
      );
      for (const { date, planet, time, separation, side } of events) {
        const neighbors = getMoonNeighbors(date, city);
        const same = neighbors.find(({ id }) => id === planet)!;
        expect(same, `${city.id} ${date} ${planet}`).toMatchObject({ time, side, separation });
      }
    }
  });

  test("separation_matches_the_view_from_the_ground", () => {
    // 逐 5 分鐘以 Astronomy Engine 的地面位置核對
    const observer = new Observer(taipei.latitude, taipei.longitude, 0);
    const locate = (body: Body, time: number) => {
      const { ra, dec, vec } = Equator(body, new Date(time), observer, true, true);
      return { vec, altitude: Horizon(new Date(time), observer, ra, dec).altitude };
    };
    const events = getMoonApproaches(
      new Date("2030-01-01T00:00:00Z"),
      new Date("2030-05-01T00:00:00Z"),
      taipei,
    );
    for (const { planet, date, time, separation } of events) {
      let closest = 180;
      for (let minutes = -900; minutes <= 900; minutes += 5) {
        const moment = time.getTime() + minutes * 60_000;
        if (locate(Body.Sun, moment).altitude >= -6) continue;
        const [moon, other] = [locate(Body.Moon, moment), locate(BODIES[planet], moment)];
        if (moon.altitude < 5 || other.altitude < 10) continue;
        closest = Math.min(closest, AngleBetween(moon.vec, other.vec));
      }
      expect(Math.abs(closest - separation), `${date} ${planet}`).toBeLessThan(0.1);
    }
  }, 20_000);
});
