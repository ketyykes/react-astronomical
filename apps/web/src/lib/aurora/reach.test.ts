import { describe, expect, test } from "vite-plus/test";

import { AURORA_PLACES, type AuroraPlaceId, resolveAuroraPlace } from "./places";
import { getClearSkyChance, getNeededKp, getOvalDistance, getReach } from "./reach";

const KPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const getNeeded = (id: AuroraPlaceId) => {
  const place = resolveAuroraPlace(id);
  return (["low", "fair", "good"] as const).map((chance) => getNeededKp(place, chance));
};

describe("離極光帶多遠", () => {
  test("oval_edge_follows_noaa", () => {
    // NOAA：Kp 0 時極光帶靠赤道的邊緣在地磁緯度 66 度，Kp 1 是 64 度，到 Kp 9 是 48 度
    // https://www.swpc.noaa.gov/content/tips-viewing-aurora
    for (const [kp, edge] of [
      [0, 66],
      [1, 64],
      [9, 48],
    ]) {
      expect(getOvalDistance({ geomagneticLatitude: edge }, kp)).toBe(0);
      expect(getOvalDistance({ geomagneticLatitude: -edge }, kp)).toBe(0);
    }
    // Kp 3 的邊緣在 60 度
    const getReaches = (kp: number, latitudes: number[]) =>
      latitudes.map((geomagneticLatitude) => getReach({ geomagneticLatitude }, kp));
    expect(getReaches(3, [61, 60, 59.9, 57, 56.9, 53, 52.9])).toEqual([
      "overhead",
      "overhead",
      "near",
      "near",
      "distant",
      "distant",
      "beyond",
    ]);
  });

  test("dim_aurora_lowers_the_chance", () => {
    // NOAA：Kp 0 到 2 時極光很暗、不太活動。同樣的距離，機會少一級，太遠時等於看不到
    const getChances = (latitude: number) =>
      KPS.map((kp) => getClearSkyChance({ geomagneticLatitude: latitude }, kp));
    expect(getChances(68.5).slice(0, 4)).toEqual(["fair", "fair", "fair", "good"]);
    // 白馬市附近：Kp 0 時離邊緣 2.4 度，在天邊但很暗
    expect(getChances(63.6).slice(0, 4)).toEqual(["low", "low", "fair", "good"]);
    // 班夫附近
    expect(getChances(58).slice(0, 6)).toEqual(["slim", "slim", "slim", "fair", "good", "good"]);
    // Kp 愈高，機會不會變少
    const order = ["slim", "low", "fair", "good"];
    for (const { geomagneticLatitude: latitude, id } of AURORA_PLACES) {
      const levels = getChances(latitude).map((chance) => order.indexOf(chance));
      expect(levels, id).toEqual([...levels].sort());
    }
  });

  test("scandinavian_places_share_the_same_offset", () => {
    // 斯堪地那維亞北部的修正地磁緯度比地理緯度低 2 到 3 度，彼此相差不到半度
    const places = AURORA_PLACES.filter(({ country }) =>
      ["norway", "sweden", "finland"].includes(country),
    );
    expect(places).toHaveLength(7);
    for (const { id, latitude, geomagneticLatitude } of places) {
      expect(Math.abs(latitude - geomagneticLatitude - 2.5), id).toBeLessThan(0.3);
    }
  });

  test("needed_kp_matches_official_tables", () => {
    // 澳洲氣象局：Kp 3 時看得到的北界是塔斯馬尼亞南部（https://sws.bom.gov.au/Aurora/1/1）
    expect(getNeeded("hobart")).toEqual([3, 5, 7]);
    // 平靜時極光帶就在頭頂，Kp 3 起才比較亮
    expect(getNeeded("yellowknife")).toEqual([0, 0, 3]);
    expect(getNeeded("tromso")).toEqual([0, 0, 3]);
    expect(getNeeded("whitehorse")).toEqual([0, 2, 3]);
    // 平靜時太遠也太暗
    expect(getNeeded("banff")).toEqual([3, 3, 5]);

    for (const place of AURORA_PLACES) {
      const [low, fair, good] = getNeeded(place.id);
      expect(low <= fair && fair <= good && good <= 9, place.id).toBe(true);
      // 剛好達到時就算，少一級就不算
      expect(getClearSkyChance(place, good), place.id).toBe("good");
      expect(getClearSkyChance(place, good - 1), place.id).not.toBe("good");
    }
  });
});
