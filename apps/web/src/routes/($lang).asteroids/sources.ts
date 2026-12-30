/** 內文引用的網頁，都實際打開確認過 */
export const SOURCES = {
  cad: "https://ssd-api.jpl.nasa.gov/doc/cad.html",
  approachList: "https://cneos.jpl.nasa.gov/ca/",
  sentry: "https://cneos.jpl.nasa.gov/sentry/",
  sizeTable: "https://cneos.jpl.nasa.gov/tools/ast_size_est.html",
  search: "https://cneos.jpl.nasa.gov/about/search_program.html",
  horizons: "https://ssd.jpl.nasa.gov/horizons/",
  asteroidFacts: "https://science.nasa.gov/solar-system/asteroids/facts/",
  fastFacts: "https://www.nasa.gov/solar-system/asteroids/asteroid-fast-facts/",
  planetaryDefense: "https://science.nasa.gov/planetary-defense-overview/",
  neoSurveyor: "https://science.nasa.gov/mission/neo-surveyor/",
  designations: "https://www.minorplanetcenter.net/iau/info/DesDoc.html",
  naming: "https://www.minorplanetcenter.net/iau/info/HowNamed.html",
  apophisSafe:
    "https://www.nasa.gov/solar-system/nasa-analysis-earth-is-safe-from-asteroid-apophis-for-100-plus-years/",
  // 網址的 view=OPC 會展開掠過資料表
  apophisApproaches: "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=99942&view=OPC",
  apophisFacts: "https://science.nasa.gov/solar-system/asteroids/apophis-facts/",
  apophisEsa: "https://www.esa.int/Space_Safety/Planetary_Defence/Apophis",
  ramses:
    "https://www.esa.int/Space_Safety/Planetary_Defence/Ramses_ESA_s_mission_to_asteroid_Apophis",
  ramsesAssembly:
    "https://www.esa.int/Space_Safety/Planetary_Defence/First_switch_on_for_ESA-JAXA_Ramses_asteroid_mission",
  yr4Nasa:
    "https://science.nasa.gov/blogs/planetary-defense/2026/03/05/new-nasa-asteroid-observations-eliminate-chance-of-2032-lunar-impact/",
  yr4Esa: "https://www.esa.int/articles/asteroid-2024-yr4-will-not-impact-the-moon",
  osirisApex: "https://science.nasa.gov/mission/osiris-apex/",
} as const;

/** JPL 的小天體頁 */
export function getJplUrl(designation: string): string {
  return `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(designation)}`;
}
