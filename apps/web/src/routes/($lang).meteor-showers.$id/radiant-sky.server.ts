import { Body, Illumination, MoonPhase } from "astronomy-engine";

import { CONSTELLATIONS } from "@/lib/astronomy/constellations.server";
import type { MeteorShower, MeteorShowerId } from "@/lib/astronomy/meteor-showers";
import { getFixedPosition, type ShowerNight } from "@/lib/astronomy/meteor-showers.server";
import { getSeparation, getSide, type MoonSide } from "@/lib/astronomy/moon-neighbors.server";
import { type ChartPoint, getSkyChartAt, type SkyChart } from "@/lib/astronomy/sky-chart.server";
import { projectDirection } from "@/lib/astronomy/sky-geometry";
import { getPhaseName, type Tonight } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";

/** 用來找輻射點的亮星，選好認、圖上又不會被標記蓋住的，不一定最近；名稱與說法在語系檔的 detail.sky.guides */
export const GUIDE_STARS = {
  quadrantids: "alkaid",
  lyrids: "vega",
  "eta-aquariids": "enif",
  "southern-delta-aquariids": "fomalhaut",
  "alpha-capricornids": "altair",
  perseids: "mirfak",
  draconids: "vega",
  "southern-taurids": "aldebaran",
  orionids: "betelgeuse",
  "northern-taurids": "aldebaran",
  leonids: "regulus",
  geminids: "pollux",
  ursids: "polaris",
} as const satisfies Record<MeteorShowerId, string>;
export type GuideStarId = (typeof GUIDE_STARS)[MeteorShowerId];

// 再低就容易被擋住，不適合當路標
const MIN_GUIDE_ALTITUDE = 10;

/** 顆數最多那一刻的天空，與輻射點在圖上的位置 */
export interface RadiantSky {
  chart: SkyChart;
  moon: Pick<Tonight["moon"], "phase" | "illumination">;
  radiant: ChartPoint;
  // 輻射點在亮星的哪一邊、相距幾度；亮星太低時為 null
  guide:
    | ({ id: GuideStarId; side: MoonSide; degrees: number; altitude: number } & ChartPoint)
    | null;
}

/** 當夜看不到時為 null */
export function getRadiantSky(
  { id }: MeteorShower,
  best: ShowerNight["best"],
  city: City,
): RadiantSky | null {
  if (!best) return null;
  const { time } = best;
  const radiant = { altitude: best.radiantAltitude, azimuth: best.radiantAzimuth };
  const { rightAscension, declination } = getGuideStar(id);
  const star = getFixedPosition({ ra: rightAscension, dec: declination }, time, city);
  return {
    chart: getSkyChartAt(time, city),
    moon: {
      phase: getPhaseName(MoonPhase(time)),
      illumination: Illumination(Body.Moon, time).phase_fraction,
    },
    radiant: projectDirection(radiant),
    guide:
      star.altitude >= MIN_GUIDE_ALTITUDE
        ? {
            id: GUIDE_STARS[id],
            ...projectDirection(star),
            side: getSide(star, radiant),
            degrees: getSeparation(star, radiant),
            altitude: star.altitude,
          }
        : null,
  };
}

function getGuideStar(id: MeteorShowerId) {
  for (const { stars } of CONSTELLATIONS) {
    const star = stars.find((item) => item.id === GUIDE_STARS[id]);
    if (star) return star;
  }
  throw new Error(`星座資料裡沒有 ${GUIDE_STARS[id]}`);
}
