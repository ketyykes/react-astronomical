import solarTerms from "@/lib/astronomy/solar-terms.json";
import { getLocalDate } from "@/lib/format-time";

const MINUTE = 60_000;

/** 依序為小寒、大寒、立春到冬至；名稱在語系檔 calendar 的 solarTerms.names */
export const SOLAR_TERM_IDS = [
  "minorCold",
  "majorCold",
  "startOfSpring",
  "rainWater",
  "awakeningOfInsects",
  "springEquinox",
  "clearAndBright",
  "grainRain",
  "startOfSummer",
  "grainBuds",
  "grainInEar",
  "summerSolstice",
  "minorHeat",
  "majorHeat",
  "startOfAutumn",
  "endOfHeat",
  "whiteDew",
  "autumnEquinox",
  "coldDew",
  "frostDescent",
  "startOfWinter",
  "minorSnow",
  "majorSnow",
  "winterSolstice",
] as const;

export type SolarTermId = (typeof SOLAR_TERM_IDS)[number];

export interface SolarTerm {
  id: SolarTermId;
  time: Date;
}

/** 某一年的二十四節氣；資料涵蓋有整年天象頁的年份 */
export function getSolarTerms(year: number): SolarTerm[] {
  const minutes = (solarTerms as Record<string, number[]>)[year] ?? [];
  return minutes.map((offset, index) => ({
    id: SOLAR_TERM_IDS[index],
    time: new Date(Date.UTC(year, 0, 1) + offset * MINUTE),
  }));
}

/** 某個當地日期所在的節氣與下一個；交節的那一整天都算。前後任一個超出資料範圍時為 null */
export function getSolarTermsOn(date: string, timeZone: string) {
  const year = Number(date.slice(0, 4));
  const terms = [year - 1, year, year + 1]
    .flatMap(getSolarTerms)
    .map((term) => ({ ...term, date: getLocalDate(term.time, timeZone) }));
  const nextIndex = terms.findIndex((term) => term.date > date);
  if (nextIndex < 1) return null;
  return { current: terms[nextIndex - 1], next: terms[nextIndex] };
}

export type CurrentSolarTerms = NonNullable<ReturnType<typeof getSolarTermsOn>>;
