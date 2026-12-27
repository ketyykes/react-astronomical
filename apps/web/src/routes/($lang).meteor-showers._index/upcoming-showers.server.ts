import type { MeteorShower } from "@/lib/astronomy/meteor-showers";
import { getUpcomingNights, type ShowerNight } from "@/lib/astronomy/meteor-showers.server";
import type { City } from "@/lib/cities";

export type UpcomingShower = Pick<MeteorShower, "id" | "zhr"> &
  Pick<ShowerNight, "peak" | "best" | "isRadiantNeverUp" | "moon">;

/** 清單只需要這些欄位，不把逐時樣本送到瀏覽器 */
export function getUpcomingShowers(now: Date, city: City): UpcomingShower[] {
  return getUpcomingNights(now, city).map(({ shower, peak, best, isRadiantNeverUp, moon }) => ({
    id: shower.id,
    zhr: shower.zhr,
    peak,
    best,
    isRadiantNeverUp,
    moon,
  }));
}
