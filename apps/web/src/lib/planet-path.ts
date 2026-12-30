import type { PlanetId } from "@/lib/astronomy/planets.server";

/** 有專頁的行星；火星的頁面是 /mars */
export const PLANET_PAGE_IDS = [
  "mercury",
  "venus",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
] as const satisfies readonly PlanetId[];

export function getPlanetPath(id: PlanetId): string {
  return id === "mars" ? "/mars" : `/planets/${id}`;
}
