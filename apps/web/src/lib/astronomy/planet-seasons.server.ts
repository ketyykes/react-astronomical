import seasonsData from "@/lib/astronomy/planet-seasons.json";
import type { PlanetNight } from "@/lib/astronomy/planets.server";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";

/** 以當地時鐘的午夜分成前後兩段 */
export type SeasonSession = "beforeMidnight" | "afterMidnight";

/** 連續看得到的第一晚與最後一晚，都是那一晚開始的日期 */
export type SeasonRange = [first: string, last: string];

export type CitySeasons = Record<NakedEyePlanet, Record<SeasonSession, SeasonRange[]>>;

/** 落在查詢範圍內的一段；超出範圍的部分已經截掉 */
export interface SeasonSpan {
  first: string;
  last: string;
  // 前一晚就看得到
  hasStarted: boolean;
  // 範圍結束後的隔天還看得到；資料的最後一晚無從得知，當作結束
  continues: boolean;
}

const SEASONS = seasonsData as unknown as Record<string, CitySeasons>;
const PLANET_IDS: NakedEyePlanet[] = ["mercury", "venus", "mars", "jupiter", "saturn"];
/** 資料涵蓋的第一晚與最後一晚 */
export const FIRST_SEASON_NIGHT = "2026-12-01";
export const LAST_SEASON_NIGHT = "2035-12-31";
const YEAR_NIGHTS = 365;

function getSpans(ranges: SeasonRange[], from: string, to: string): SeasonSpan[] {
  return ranges
    .filter(([first, last]) => last >= from && first <= to)
    .map(([first, last]) => ({
      first: first < from ? from : first,
      last: last > to ? to : last,
      hasStarted: first < from,
      continues: last > to,
    }));
}

/** 從某一晚起的一年，每顆肉眼行星在午夜前與午夜後看得到的期間；資料用完後為 null，要重新產生 */
export function getPlanetSeasons(night: string, city: City) {
  if (night > LAST_SEASON_NIGHT) return null;
  const yearEnd = addDays(night, YEAR_NIGHTS - 1);
  const to = yearEnd < LAST_SEASON_NIGHT ? yearEnd : LAST_SEASON_NIGHT;
  return {
    from: night,
    to,
    planets: PLANET_IDS.map((id) => ({
      id,
      beforeMidnight: getSpans(SEASONS[city.id][id].beforeMidnight, night, to),
      afterMidnight: getSpans(SEASONS[city.id][id].afterMidnight, night, to),
    })),
  };
}

export type PlanetSeasons = NonNullable<ReturnType<typeof getPlanetSeasons>>;

export interface NextSeason {
  night: string;
  session: SeasonSession;
}

/** 某一晚看不到時，之後最早看得到的那一晚；資料範圍內沒有時為 null */
export function getNextSeason(id: NakedEyePlanet, night: string, city: City): NextSeason | null {
  if (night < FIRST_SEASON_NIGHT) return null;
  const seasons = SEASONS[city.id][id];
  const [next] = (["beforeMidnight", "afterMidnight"] as const)
    .flatMap((session) => {
      const range = seasons[session].find(([first]) => first > night);
      return range ? [{ night: range[0], session }] : [];
    })
    .sort((a, b) => a.night.localeCompare(b.night));
  return next ?? null;
}

/** 那一晚看不到的肉眼行星，各自下一次看得到的那一晚 */
export function getNextSeasons({ planets }: PlanetNight, night: string, city: City) {
  const seasons: Partial<Record<NakedEyePlanet, NextSeason>> = {};
  for (const id of PLANET_IDS) {
    if (planets.find((planet) => planet.id === id)?.isVisible) continue;
    const next = getNextSeason(id, night, city);
    if (next) seasons[id] = next;
  }
  return seasons;
}

export type NextSeasons = ReturnType<typeof getNextSeasons>;
