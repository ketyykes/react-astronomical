import { expect, test } from "vite-plus/test";

import type { Exoplanet } from "@/lib/exoplanets/exoplanets";

import { createSearchEntries, searchPlanets } from "./search-planets";
import "@/locales/texts/exoplanets";

const NAMES = [
  "Barnard b",
  "tau Boo b",
  "51 Peg b",
  "Kepler-1869 b",
  "Kepler-186 b",
  "Kepler-186 f",
  "KOI-186 b",
];
const entries = createSearchEntries(NAMES.map((name) => ({ name }) as Exoplanet));

function search(query: string): string[] {
  return searchPlanets(entries, query).map(({ name }) => name);
}

test("planet_search_ranks_exact_star_first", () => {
  // 恆星名稱完全相符的在前，其次是開頭相符，最後才是中間相符
  for (const query of ["克卜勒-186", "kepler 186", "Kepler-186"]) {
    expect(search(query), query).toEqual(["Kepler-186 b", "Kepler-186 f", "Kepler-1869 b"]);
  }
  expect(search("186")).toEqual(["Kepler-1869 b", "Kepler-186 b", "Kepler-186 f", "KOI-186 b"]);
  expect(search("kepler-186 f")).toEqual(["Kepler-186 f"]);
});

test("planet_search_ignores_accents_and_punctuation", () => {
  for (const query of ["Tau Bootis", "tau boötis b", "牧夫座τ"]) {
    expect(search(query), query).toEqual(["tau Boo b"]);
  }
  for (const query of ["barnards star", "Barnard\u2019s Star b", "巴納德星"]) {
    expect(search(query), query).toEqual(["Barnard b"]);
  }
  // 全形的英文與數字
  expect(search("飛馬座５１ｂ")).toEqual(["51 Peg b"]);
  expect(search("’ -")).toEqual([]);
});
