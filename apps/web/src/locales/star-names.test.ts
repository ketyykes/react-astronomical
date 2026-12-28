import { describe, expect, test } from "vite-plus/test";

import { CONSTELLATIONS } from "@/lib/astronomy/constellations.server";

import { getStarName } from "./star-names.server";
import zhStarNames from "./zh-TW/star-names.server";

const stars = CONSTELLATIONS.flatMap((constellation) =>
  constellation.stars.map((star) => ({ star, constellationId: constellation.id })),
);

describe("恆星名稱", () => {
  test("star_names_match_data", () => {
    // 資料檔的代稱改變時，對照表要一起重新產生
    const ids = new Set(stars.map(({ star }) => star.id));
    expect(Object.keys(zhStarNames).filter((id) => !ids.has(id))).toEqual([]);

    for (const { star, constellationId } of stars) {
      for (const locale of ["zh-TW", "en"] as const) {
        expect(getStarName(star, constellationId, locale), star.id).not.toMatch(/undefined|^\s*$/);
      }
      // 市區也看得到的亮星都要有中文名稱
      if (star.magnitude < 2) {
        expect(zhStarNames, star.id).toHaveProperty([star.id]);
      }
    }
  });

  test("unnamed_star_uses_designation", () => {
    const orion = stars.filter(({ constellationId }) => constellationId === "ori");
    const rigel = orion.find(({ star }) => star.designation === "β")!;
    expect(getStarName(rigel.star, "ori", "zh-TW")).toBe("參宿七");
    expect(getStarName(rigel.star, "ori", "en")).toBe("Rigel");

    const unnamed = { ...rigel.star, id: "ori-pi3", designation: "π³", name: null };
    expect(getStarName(unnamed, "ori", "zh-TW")).toBe("獵戶座 π³ 星");
    expect(getStarName(unnamed, "ori", "en")).toBe("π³ Orionis");
  });
});
