import type { Locale } from "@/i18n/config";
import { CONSTELLATION_IDS } from "@/lib/astronomy/constellation-ids";
import { getAllEclipses } from "@/lib/astronomy/eclipses.server";
import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";
import { CALENDAR_YEARS } from "@/lib/astronomy/year-events";
import { PLANET_PAGE_IDS } from "@/lib/planet-path";
import { SUN_SPOTS } from "@/lib/sun-spots/sun-spots";
import type resources from "@/locales";

/**
 * 可被搜尋引擎收錄的公開頁面，llms.txt 由此產生。
 * path 不含語系前綴；namespace 是語系檔的名稱，該檔案需有 meta.title 與 meta.description。
 */
export const PUBLIC_PAGES = [
  { path: "/", namespace: "home" },
  { path: "/sky", namespace: "sky-chart" },
  { path: "/stargazing", namespace: "stargazing" },
  { path: "/stargazing/taiwan", namespace: "stargazing-spots" },
  { path: "/sun", namespace: "sun" },
  { path: "/sun/taiwan", namespace: "sun-spots" },
  { path: "/sun/street-sunsets", namespace: "street-sunsets" },
  { path: "/constellations", namespace: "constellations" },
  { path: "/constellations/zodiac", namespace: "zodiac" },
  { path: "/milky-way", namespace: "milky-way" },
  // 會轉到現在的年份；sitemap 改列每一年的頁面
  { path: "/calendar", namespace: "calendar" },
  { path: "/eclipses", namespace: "eclipses" },
  { path: "/meteor-showers", namespace: "meteors" },
  { path: "/aurora", namespace: "aurora" },
  { path: "/moon", namespace: "moon" },
  { path: "/moon-landings", namespace: "moon-landings" },
  { path: "/planets", namespace: "planets" },
  { path: "/solar-system", namespace: "solar-system" },
  { path: "/asteroids", namespace: "asteroids" },
  { path: "/exoplanets", namespace: "exoplanets" },
  { path: "/iss", namespace: "iss" },
  { path: "/iss/tiangong", namespace: "tiangong" },
  { path: "/launches", namespace: "launches" },
  { path: "/probes", namespace: "probes" },
  { path: "/history", namespace: "history" },
  { path: "/mars", namespace: "mars" },
  { path: "/mars-landings", namespace: "mars-landings" },
  { path: "/lab", namespace: "lab" },
  { path: "/black-hole", namespace: "black-hole" },
  { path: "/wormhole", namespace: "wormhole" },
  { path: "/time-dilation", namespace: "time-dilation" },
  { path: "/gravity", namespace: "gravity" },
  { path: "/scale", namespace: "scale" },
  { path: "/birthday", namespace: "birthday" },
  { path: "/widgets", namespace: "widgets" },
  { path: "/developers", namespace: "developers" },
] as const satisfies readonly {
  path: string;
  namespace: keyof (typeof resources)[Locale];
}[];

/** 所有可被收錄的路徑（不含語系前綴），包含每一年的整年天象與滿月、火星以外的每顆行星、每個星座、每一次日月食、每一場流星雨與看日出日落的地點的專頁，sitemap 由此產生 */
export function getSitePaths(): string[] {
  return [
    ...PUBLIC_PAGES.map(({ path }) => path).filter((path) => path !== "/calendar"),
    // 滿月的頁面到 2050 年都有，只列出和整年天象相同的年份
    ...CALENDAR_YEARS.flatMap((year) => [`/calendar/${year}`, `/moon/${year}`]),
    ...PLANET_PAGE_IDS.map((id) => `/planets/${id}`),
    ...CONSTELLATION_IDS.map((id) => `/constellations/${id}`),
    ...getAllEclipses().map(({ slug }) => `/eclipses/${slug}`),
    ...METEOR_SHOWERS.map(({ id }) => `/meteor-showers/${id}`),
    ...SUN_SPOTS.map(({ id }) => `/sun/taiwan/${id}`),
  ];
}
