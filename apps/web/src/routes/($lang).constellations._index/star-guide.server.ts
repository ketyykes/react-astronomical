import type { Locale } from "@/i18n/config";
import { getTargetVisibilities } from "@/lib/astronomy/constellations.server";
import { DEEP_SKY_OBJECTS } from "@/lib/astronomy/deep-sky-objects";
import { getStarPatterns } from "@/lib/astronomy/star-patterns.server";
import type { City } from "@/lib/cities";
import { getStarName } from "@/locales/star-names.server";

import { buildPatternGlyph } from "./constellation-glyphs.server";

const COUNT_PER_VIEW = 2;
const VIEWS = ["eye", "binoculars", "telescope"] as const;
// 太低時會被霧氣與光害蓋過，暗的天體更難看到
const OBJECT_ALTITUDE = 30;

/** 認星座的入門：四季的大三角，以及今晚升得夠高、每種工具各兩個的星雲星團 */
export function getStarGuide(now: Date, city: City, locale: Locale) {
  const visibilities = getTargetVisibilities(DEEP_SKY_OBJECTS, now, city);
  return {
    patterns: getStarPatterns(now, city).map(({ id, stars, nextMonth, tonight }) => ({
      id,
      glyph: buildPatternGlyph(stars.map(({ star }) => star)),
      stars: stars.map(({ constellation, star }) => ({
        constellation,
        name: getStarName(star, constellation, locale),
      })),
      nextMonth,
      tonight,
    })),
    objects: VIEWS.flatMap((tool) =>
      DEEP_SKY_OBJECTS.flatMap(({ id, constellation, view }, index) => {
        const { tonight } = visibilities[index];
        if (view !== tool || !tonight || tonight.altitude < OBJECT_ALTITUDE) return [];
        return [{ id, constellation, view, ...tonight }];
      }).slice(0, COUNT_PER_VIEW),
    ),
  };
}

export type StarGuide = ReturnType<typeof getStarGuide>;
