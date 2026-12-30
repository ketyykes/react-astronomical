import {
  type CitySeasons,
  FIRST_SEASON_NIGHT,
  LAST_SEASON_NIGHT,
  type SeasonSession,
} from "@/lib/astronomy/planet-seasons.server";
import { getPlanetNight } from "@/lib/astronomy/planets.server";
import { toInstant } from "@/lib/astronomy/sky-time";
import {
  getAfternoon,
  MIN_PLANET_DURATION,
  type NakedEyePlanet,
} from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import { CITIES, type City } from "@/lib/cities";

const PLANETS: NakedEyePlanet[] = ["mercury", "venus", "mars", "jupiter", "saturn"];

/** 那一晚的時段落在午夜前、午夜後，或兩邊都有；兩邊都不到 5 分鐘時算在較長的那邊 */
function getSessions(start: Date, end: Date, midnight: number): SeasonSession[] {
  const before = Math.min(end.getTime(), midnight) - start.getTime();
  const after = end.getTime() - Math.max(start.getTime(), midnight);
  const sessions: SeasonSession[] = [];
  if (before >= MIN_PLANET_DURATION) sessions.push("beforeMidnight");
  if (after >= MIN_PLANET_DURATION) sessions.push("afterMidnight");
  if (sessions.length > 0) return sessions;
  return [before >= after ? "beforeMidnight" : "afterMidnight"];
}

function findCitySeasons(city: City): CitySeasons {
  const seasons = Object.fromEntries(
    PLANETS.map((id) => [id, { beforeMidnight: [], afterMidnight: [] }]),
  ) as unknown as CitySeasons;

  for (let night = FIRST_SEASON_NIGHT; night <= LAST_SEASON_NIGHT; night = addDays(night, 1)) {
    const midnight = new Date(
      toInstant({ date: addDays(night, 1), time: "00:00" }, city.timeZone),
    ).getTime();
    for (const planet of getPlanetNight(getAfternoon(night, city), city).planets) {
      const season = seasons[planet.id as NakedEyePlanet];
      if (!season || !planet.isVisible) continue;
      for (const session of getSessions(planet.start, planet.end, midnight)) {
        const last = season[session].at(-1);
        if (last && addDays(last[1], 1) === night) last[1] = night;
        else season[session].push([night, night]);
      }
    }
  }
  return seasons;
}

/** 逐晚找出各城市看得到每顆肉眼行星的期間，由 generate-planet-seasons.ts 使用 */
export function findPlanetSeasons(): Record<string, CitySeasons> {
  return Object.fromEntries(CITIES.map((city) => [city.id, findCitySeasons(city)]));
}
