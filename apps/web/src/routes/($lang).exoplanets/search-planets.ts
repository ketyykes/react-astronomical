import { SUPPORTED_LOCALES } from "@/i18n/config";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";

import { getDisplayName } from "./exoplanet-text";

export interface SearchEntry {
  planet: Exoplanet;
  // 原名與各語系的名稱
  names: string[];
}

/** 不分大小寫、空格與連字號 */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[\s-]/g, "");
}

export function createSearchEntries(planets: Exoplanet[]): SearchEntry[] {
  return planets.map((planet) => ({
    planet,
    names: [
      planet.name,
      ...SUPPORTED_LOCALES.map((locale) => getDisplayName(planet.name, locale)),
    ].map(normalize),
  }));
}

/** 名稱含有 query 的行星，開頭相符的在前，其餘由近到遠 */
export function searchPlanets(entries: SearchEntry[], query: string): Exoplanet[] {
  const text = normalize(query);
  if (text === "") {
    return [];
  }
  const starting: Exoplanet[] = [];
  const containing: Exoplanet[] = [];
  for (const { planet, names } of entries) {
    if (names.some((name) => name.startsWith(text))) {
      starting.push(planet);
    } else if (names.some((name) => name.includes(text))) {
      containing.push(planet);
    }
  }
  return [...starting, ...containing];
}
