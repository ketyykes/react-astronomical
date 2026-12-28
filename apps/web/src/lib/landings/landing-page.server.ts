import type { Locale } from "@/i18n/config";
import enMars from "@/locales/en/mars-missions.server";
import enMoon from "@/locales/en/moon-missions.server";
import zhMars from "@/locales/zh-TW/mars-missions.server";
import zhMoon from "@/locales/zh-TW/moon-missions.server";

import { DATA_DATE, type Landing, MARS_LANDINGS, MOON_LANDINGS } from "./landings.server";
import { getSubsolarPoint, type GlobeBody } from "./subsolar.server";

interface MissionTexts {
  name: string;
  place: string;
  summary: string;
  status: string;
}

export type LandingMission = Landing & MissionTexts;

const LANDINGS: Record<GlobeBody, readonly Landing[]> = {
  moon: MOON_LANDINGS,
  mars: MARS_LANDINGS,
};
const TEXTS: Record<GlobeBody, Record<Locale, Record<string, MissionTexts>>> = {
  moon: { "zh-TW": zhMoon, en: enMoon },
  mars: { "zh-TW": zhMars, en: enMars },
};

/** 登陸頁的資料：依年代排列的任務（含目前語系的說明），以及 now 當時的太陽直射點 */
export function getLandingPage(body: GlobeBody, locale: Locale, now: Date) {
  return {
    dataDate: DATA_DATE,
    missions: LANDINGS[body].map((landing): LandingMission => ({
      ...landing,
      ...TEXTS[body][locale][landing.id],
    })),
    sun: getSubsolarPoint(body, now),
  };
}
