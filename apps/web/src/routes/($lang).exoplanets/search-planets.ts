import { SUPPORTED_LOCALES } from "@/i18n/config";
import { type Exoplanet, getStarName } from "@/lib/exoplanets/exoplanets";

import { getDisplayName } from "./exoplanet-text";

export interface SearchEntry {
  planet: Exoplanet;
  // 原名與各語系的名稱，以及它們的恆星名稱
  names: string[];
  stars: string[];
}

/** 不分大小寫、全形半形、變音符號、空格、連字號與撇號 */
function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\p{M}\s\p{Pd}'’]/gu, "");
}

export function createSearchEntries(planets: Exoplanet[]): SearchEntry[] {
  return planets.map((planet) => {
    const names = [
      planet.name,
      ...SUPPORTED_LOCALES.map((locale) => getDisplayName(planet.name, locale)),
    ];
    return {
      planet,
      names: names.map(normalize),
      stars: names.map((name) => normalize(getStarName(name))),
    };
  });
}

/** 名稱含有 query 的行星；恆星名稱完全相符的在前，其次是開頭相符，各組由近到遠 */
export function searchPlanets(entries: SearchEntry[], query: string): Exoplanet[] {
  const text = normalize(query);
  if (text === "") {
    return [];
  }
  const exact: Exoplanet[] = [];
  const starting: Exoplanet[] = [];
  const containing: Exoplanet[] = [];
  for (const { planet, names, stars } of entries) {
    if (stars.includes(text)) {
      exact.push(planet);
    } else if (names.some((name) => name.startsWith(text))) {
      starting.push(planet);
    } else if (names.some((name) => name.includes(text))) {
      containing.push(planet);
    }
  }
  return [...exact, ...starting, ...containing];
}
