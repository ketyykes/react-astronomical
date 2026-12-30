import type { TFunction } from "i18next";

import type { LunarEclipse, SolarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { getMoonYear, isBlueMoon, type MoonEvent } from "@/lib/astronomy/moon-year.server";
import type { City } from "@/lib/cities";
import { getVisibility } from "@/lib/eclipse-format";

/** 產生這一頁的內容所需的文字，第一個是預設的分類 */
export const TEXT_NAMESPACES = ["moon-year", "eclipses", "cities"] as const;

type PageText = TFunction<typeof TEXT_NAMESPACES>;

export type FullMoonTag = "largest" | "smallest" | "super" | "blue" | "midAutumn";

/** 日月食的名稱與所選城市看不看得到，連到專頁 */
function getEclipseLink(eclipse: SolarEclipse | LunarEclipse, city: City, t: PageText) {
  const kind =
    eclipse.type === "solar"
      ? t(`eclipses:solar.${eclipse.kind}`)
      : t(`eclipses:lunar.${eclipse.kind}`);
  const visibility = getVisibility(eclipse, city.id);
  let key: "visible" | "faint" | "hidden" = "visible";
  if (visibility === "none") key = "hidden";
  if (visibility === "faint") key = "faint";
  return {
    path: `/eclipses/${eclipse.slug}`,
    text: t(`eclipse.${key}`, { kind, city: t(`cities:${city.id}`) }),
  };
}

function createRow(
  { time, date, lunar, festival, eclipse }: MoonEvent<SolarEclipse | LunarEclipse>,
  city: City,
  t: PageText,
) {
  return {
    time,
    date,
    lunar,
    festival,
    eclipse: eclipse && getEclipseLink(eclipse, city, t),
  };
}

/** 年份頁的內容：一整年的滿月與新月，以及最大、最小與中秋的滿月 */
export function getMoonYearPage(year: number, city: City, t: PageText) {
  const { fullMoons, newMoons, largest, smallest, midAutumn } = getMoonYear(year, city);

  return {
    year,
    city,
    largest: { date: largest.date, distanceKm: largest.distanceKm },
    smallest: { date: smallest.date, distanceKm: smallest.distanceKm },
    midAutumn: {
      date: midAutumn.date,
      fullMoon: { date: midAutumn.fullMoon.date, time: midAutumn.fullMoon.time },
    },
    fullMoons: fullMoons.map((moon, index) => {
      const tags: Record<FullMoonTag, boolean> = {
        largest: moon === largest,
        smallest: moon === smallest,
        super: moon.isSuper,
        blue: isBlueMoon(fullMoons, index),
        // 就在中秋當天時，農曆的節日已經寫出來
        midAutumn: moon === midAutumn.fullMoon && moon.festival !== "midAutumn",
      };
      return {
        ...createRow(moon, city, t),
        distanceKm: moon.distanceKm,
        tags: (Object.keys(tags) as FullMoonTag[]).filter((tag) => tags[tag]),
      };
    }),
    newMoons: newMoons.map((moon) => createRow(moon, city, t)),
  };
}

export type MoonYearPage = ReturnType<typeof getMoonYearPage>;
