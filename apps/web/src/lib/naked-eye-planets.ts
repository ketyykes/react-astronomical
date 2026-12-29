import type { HiddenPlanetNight } from "@/lib/astronomy/planets.server";
import type { PlanetTonight } from "@/lib/astronomy/tonight-outlook.server";

/** 今晚在天上、肉眼看得到的行星，依最佳時刻排列 */
export function getNakedEyePlanets(
  planets: (PlanetTonight | HiddenPlanetNight)[],
): PlanetTonight[] {
  return planets
    .filter((planet): planet is PlanetTonight => planet.isVisible)
    .filter(({ equipment }) => equipment === "nakedEye")
    .sort((a, b) => a.bestTime.getTime() - b.bestTime.getTime());
}
