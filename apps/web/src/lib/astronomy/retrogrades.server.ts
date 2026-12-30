import type { PlanetId } from "@/lib/astronomy/planets.server";
import retrogradesData from "@/lib/astronomy/retrogrades-data.json";

/** 一次逆行，時刻為 UTC 的 ISO 字串（到分），與觀測地點無關 */
export interface RetrogradeRecord {
  planet: PlanetId;
  start: string;
  end: string;
}

export interface Retrograde {
  planet: PlanetId;
  start: Date;
  end: Date;
}

const RETROGRADES: Retrograde[] = (retrogradesData as RetrogradeRecord[]).map(
  ({ planet, start, end }) => ({ planet, start: new Date(start), end: new Date(end) }),
);
const OTHER_PLANETS = ["venus", "mars", "jupiter", "saturn", "uranus", "neptune"] as const;

/** 還沒結束的水星逆行，與其他行星目前或下一次的逆行，都依時間排列 */
export function getRetrogrades(now: Date, mercuryCount: number) {
  const upcoming = RETROGRADES.filter(({ end }) => end > now);
  return {
    mercury: upcoming.filter(({ planet }) => planet === "mercury").slice(0, mercuryCount),
    others: OTHER_PLANETS.flatMap((id) => upcoming.find(({ planet }) => planet === id) ?? []).sort(
      (a, b) => a.start.getTime() - b.start.getTime(),
    ),
  };
}
