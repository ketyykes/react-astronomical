import type { Locale } from "@/i18n/config";
import { getAllEclipses } from "@/lib/astronomy/eclipses.server";
import { findEclipseMap } from "@/lib/eclipse-map/eclipse-map.server";
import { getLongestPlace, getPathRegions } from "@/lib/eclipse-map/eclipse-regions";

import { getMapTrack, getTrackPath, placeYears } from "./shadow-tour/tour-map";
import type { TotalEclipse } from "./shadow-tour/tour-scene";

const COUNT = 10;

/** 接下來的日全食與畫出全食帶需要的資料；全環食與沒有最久地點的不列 */
export function getTotalEclipses(now: Date, locale: Locale): TotalEclipse[] {
  const eclipses = getAllEclipses()
    .flatMap(({ type, kind, slug, peak }) => {
      if (type !== "solar" || kind !== "total" || Date.parse(peak) <= now.getTime()) return [];
      const map = findEclipseMap(slug);
      const longest = map?.path?.longest;
      const place = getLongestPlace(slug, locale);
      const regions = getPathRegions(slug, locale);
      if (!map || !longest || !place || !regions) return [];
      return [{ slug, elements: map.elements, longest, place, regions }];
    })
    .slice(0, COUNT);
  const tracks = eclipses.map(({ elements }) => getMapTrack(elements));
  const years = placeYears(tracks);
  return eclipses.map((eclipse, index) => ({
    ...eclipse,
    track: getTrackPath(tracks[index]),
    yearAt: years[index],
  }));
}
