import { METEOR_SHOWERS, type MeteorShower } from "@/lib/astronomy/meteor-showers";
import { getUpcomingNight, type ShowerNight } from "@/lib/astronomy/meteor-showers.server";
import type { City } from "@/lib/cities";

export type UpcomingShower = Pick<MeteorShower, "id" | "zhr"> &
  Pick<ShowerNight, "peak" | "best" | "isRadiantNeverUp" | "moon">;

/** 每場流星雨在所選城市下一次的觀賞條件，依極大時間排序 */
export function getUpcomingShowers(now: Date, city: City): UpcomingShower[] {
  return METEOR_SHOWERS.map((shower) => {
    const { peak, best, isRadiantNeverUp, moon } = getUpcomingNight(shower, now, city);
    const { id, zhr } = shower;
    return { id, zhr, peak, best, isRadiantNeverUp, moon };
  }).sort((a, b) => a.peak.getTime() - b.peak.getTime());
}
