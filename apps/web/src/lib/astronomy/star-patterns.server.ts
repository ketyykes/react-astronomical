import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";
import {
  type ConstellationStar,
  getConstellation,
  getTargetVisibilities,
} from "@/lib/astronomy/constellations.server";
import type { City } from "@/lib/cities";

const DEGREE = Math.PI / 180;

// 依冬、春、夏、秋排列，每個圖形的星依連線的順序
const PATTERNS = [
  {
    id: "winter-triangle",
    stars: [
      ["cma", "sirius"],
      ["ori", "betelgeuse"],
      ["cmi", "procyon"],
    ],
  },
  {
    id: "spring-triangle",
    stars: [
      ["boo", "arcturus"],
      ["vir", "spica"],
      ["leo", "denebola"],
    ],
  },
  {
    id: "summer-triangle",
    stars: [
      ["lyr", "vega"],
      ["cyg", "deneb"],
      ["aql", "altair"],
    ],
  },
  {
    id: "autumn-square",
    stars: [
      ["peg", "scheat"],
      ["peg", "markab"],
      ["peg", "algenib"],
      ["and", "alpheratz"],
    ],
  },
] as const satisfies { id: string; stars: [IauConstellationId, string][] }[];

export type StarPatternId = (typeof PATTERNS)[number]["id"];

interface PatternStar {
  constellation: IauConstellationId;
  star: ConstellationStar;
}

const STAR_PATTERNS = PATTERNS.map(({ id, stars }) => {
  const items = stars.map(([constellation, starId]): PatternStar => ({
    constellation,
    star: getConstellation(constellation)!.stars.find((star) => star.id === starId)!,
  }));
  return { id, stars: items, center: getCenter(items.map(({ star }) => star)) };
});

/** 各星方向的平均；赤經可能跨過 0 度，不能直接平均 */
function getCenter(stars: ConstellationStar[]) {
  let [x, y, z] = [0, 0, 0];
  for (const { rightAscension, declination } of stars) {
    x += Math.cos(declination * DEGREE) * Math.cos(rightAscension * DEGREE);
    y += Math.cos(declination * DEGREE) * Math.sin(rightAscension * DEGREE);
    z += Math.sin(declination * DEGREE);
  }
  return {
    rightAscension: (Math.atan2(y, x) / DEGREE + 360) % 360,
    declination: Math.atan2(z, Math.hypot(x, y)) / DEGREE,
  };
}

/** 四季的大三角與秋季四邊形今晚什麼時候最高；要每顆星都升得到 10 度才算看得到 */
export function getStarPatterns(now: Date, city: City) {
  const visibilities = getTargetVisibilities(
    STAR_PATTERNS.map(({ center, stars }) => ({ ...center, parts: stars.map(({ star }) => star) })),
    now,
    city,
  );
  return STAR_PATTERNS.map(({ id, stars }, index) => ({ id, stars, ...visibilities[index] }));
}
