import solarTerms from "@/lib/astronomy/solar-terms.json";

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

/** 某一年的二十四節氣；資料涵蓋有整年天象頁的年份 */
export function getSolarTerms(year: number): { id: SolarTermId; time: Date }[] {
  const minutes = (solarTerms as Record<string, number[]>)[year] ?? [];
  return minutes.map((offset, index) => ({
    id: SOLAR_TERM_IDS[index],
    time: new Date(Date.UTC(year, 0, 1) + offset * MINUTE),
  }));
}
