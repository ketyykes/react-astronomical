import { describe, expect, test } from "vite-plus/test";

import { getSighting, getSkylineAltitude, getSpot } from "./sightings.server";
import type { SunSpotId } from "./sun-spots";

const MINUTE = 60_000;
const DEGREE = Math.PI / 180;

/** 台灣時間從零時起算的分鐘 */
const toMinuteOfDay = (time: number) => ((time + 8 * 60 * MINUTE) % (1440 * MINUTE)) / MINUTE;
const parseMinute = (text: string) => {
  const [hours, minutes] = text.split(":").map(Number);
  return hours * 60 + minutes;
};

describe("看得到太陽的時刻", () => {
  test("sighting_matches_alishan_timetable", () => {
    // 阿里山林業鐵路「祝山觀日平台日出時間概況表」（https://afrts.forest.gov.tw/TI01_2.aspx），
    // 每 5 天一筆，一列是一段、一欄是一個月。數字最接近每一段的最後一天
    const TIMETABLE: [number, string][] = [
      [5, "07:05 07:02 06:40 06:00 05:29 05:19 05:25 05:36 05:48 06:13 06:32 06:50"],
      [10, "07:08 07:01 06:33 05:50 05:28 05:21 05:27 05:40 05:50 06:18 06:35 06:54"],
      [15, "07:06 06:54 06:28 05:42 05:25 05:19 05:30 05:41 05:56 06:20 06:37 06:57"],
      [20, "07:05 06:52 06:18 05:39 05:23 05:20 05:32 05:45 05:58 06:21 06:40 06:59"],
      [25, "07:05 06:47 06:13 05:35 05:21 05:24 05:33 05:46 06:01 06:23 06:43 07:03"],
      [31, "07:03 06:45 06:06 05:30 05:20 05:25 05:34 05:47 06:09 06:30 06:48 07:04"],
    ];
    const differences = TIMETABLE.flatMap(([lastDay, row]) =>
      row.split(" ").map((text, month) => {
        const day = Math.min(lastDay, new Date(Date.UTC(2027, month + 1, 0)).getUTCDate());
        const date = new Date(Date.UTC(2027, month, day)).toISOString().slice(0, 10);
        const { time } = getSighting(getSpot("alishan")!, date);
        return Math.abs(toMinuteOfDay(time) - parseMinute(text));
      }),
    ).sort((a, b) => a - b);

    expect(differences).toHaveLength(72);
    expect(differences[36]).toBeLessThan(1.5);
    expect(differences.at(-1)).toBeLessThanOrEqual(6);
  });

  test("sighting_matches_museum_at_the_coast", () => {
    // 臺北天文館公布的 2027 年元旦日出（https://www.ctee.com.tw/news/20261221701106-431401）
    const MUSEUM: [SunSpotId, string][] = [
      ["sanxiantai", "06:34"],
      ["taimali", "06:35"],
      ["longpan", "06:33"],
      ["sandiaojiao", "06:35"],
    ];
    for (const [id, text] of MUSEUM) {
      const { time, azimuth } = getSighting(getSpot(id)!, "2027-01-01");
      expect(Math.abs(toMinuteOfDay(time) - parseMinute(text)), id).toBeLessThanOrEqual(1);
      expect(azimuth, id).toBeCloseTo(115, -0.5);
    }
  });

  test("horizon_matches_known_peaks", () => {
    // 方位與仰角由山頂的座標、公告的海拔、地球曲率與 0.13 的折射係數直接算出，沒有用到高程資料
    const PEAKS: [SunSpotId, string, [number, number, number]][] = [
      ["alishan", "玉山主峰", [23.47, 120.9573, 3952]],
      ["alishan", "玉山南峰", [23.4467, 120.9583, 3844]],
      ["sun-moon-lake", "水社大山", [23.8422, 120.9678, 2059]],
      ["waiao", "龜山島", [24.8417, 121.9528, 398]],
    ];
    for (const [id, name, [latitude, longitude, elevation]] of PEAKS) {
      const spot = getSpot(id)!;
      const north = (latitude - spot.latitude) * 110_800;
      const east =
        (longitude - spot.longitude) *
        111_320 *
        Math.cos(((latitude + spot.latitude) / 2) * DEGREE);
      const distance = Math.hypot(north, east);
      const azimuth = (Math.atan2(east, north) / DEGREE + 360) % 360;
      const drop = (distance ** 2 * (1 - 0.13)) / (2 * 6_371_000);
      const altitude = Math.atan((elevation - spot.elevation - 2 - drop) / distance) / DEGREE;

      expect(Math.abs(getSkylineAltitude(spot, azimuth) - altitude), name).toBeLessThan(0.3);
    }
  });

  test("summit_sees_the_sun_earlier", () => {
    const spot = getSpot("yushan")!;
    const { time, flatTime, azimuth } = getSighting(spot, "2027-01-01");

    expect(flatTime - time).toBeGreaterThan(5 * MINUTE);
    // 海平面的俯角，航海常用的近似式：1.76 角分乘以高度（公尺）的平方根
    const dip = (1.76 * Math.sqrt(3952)) / 60;
    expect(getSkylineAltitude(spot, azimuth)).toBeCloseTo(-dip, 1);
  });

  test("sunset_is_the_last_moment_the_sun_is_up", () => {
    // 前方是海，和平坦的地平線幾乎相同
    const flat = getSighting(getSpot("anping")!, "2027-01-01");
    expect(Math.abs(flat.time - flat.flatTime)).toBeLessThanOrEqual(MINUTE);
    expect(toMinuteOfDay(flat.time)).toBeCloseTo(parseMinute("17:25"), -0.5);
    // 二延平步道在 1,400 公尺高，比海平面晚幾分鐘才看到日落
    const high = getSighting(getSpot("eryanping")!, "2027-01-01");
    expect(high.time - high.flatTime).toBeGreaterThan(2 * MINUTE);
    expect(high.azimuth).toBeGreaterThan(240);
  });
});
