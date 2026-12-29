import { describe, expect, test } from "vite-plus/test";

import { AURORA_PLACES, type AuroraPlaceId, resolveAuroraPlace } from "./places";
import { getNeededKp, getOvalDistance, getReach } from "./reach";

const getNeeded = (id: AuroraPlaceId) => getNeededKp(resolveAuroraPlace(id));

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
    expect([-1, 0, 0.1, 3, 3.1, 7, 7.1].map(getReach)).toEqual([
      "overhead",
      "overhead",
      "near",
      "near",
      "distant",
      "distant",
      "beyond",
    ]);
  });

  test("needed_kp_matches_official_tables", () => {
    // 澳洲氣象局：Kp 3 時看得到的北界是塔斯馬尼亞南部（https://sws.bom.gov.au/Aurora/1/1）
    expect(getNeeded("hobart")).toEqual({ horizon: 3, overhead: 7 });
    // 平靜時極光帶就在頭頂
    expect(getNeeded("yellowknife")).toEqual({ horizon: 0, overhead: 0 });
    expect(getNeeded("tromso")).toEqual({ horizon: 0, overhead: 0 });
    expect(getNeeded("rovaniemi")).toEqual({ horizon: 0, overhead: 2 });
    expect(getNeeded("banff")).toEqual({ horizon: 1, overhead: 5 });

    for (const place of AURORA_PLACES) {
      const { horizon, overhead } = getNeededKp(place);
      // 剛好達到時就算，少一級就不算
      expect(getReach(getOvalDistance(place, overhead)), place.id).toBe("overhead");
      expect(getReach(getOvalDistance(place, horizon)), place.id).not.toBe("beyond");
      if (horizon > 0) {
        expect(getReach(getOvalDistance(place, horizon - 1)), place.id).toBe("beyond");
      }
      expect(overhead, place.id).toBeLessThanOrEqual(9);
    }
  });
});
