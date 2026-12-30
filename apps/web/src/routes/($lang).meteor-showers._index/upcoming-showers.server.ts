import type { MeteorShower } from "@/lib/astronomy/meteor-showers";
import {
  getActiveShowers,
  getUpcomingNights,
  type ShowerNight,
} from "@/lib/astronomy/meteor-showers.server";
import { getTonightDate } from "@/lib/astronomy/moon.server";
import { getAfternoon, getLatestNoon } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";

export type UpcomingShower = Pick<MeteorShower, "id"> &
  Pick<ShowerNight, "peak" | "nightStart" | "best" | "isRadiantNeverUp" | "moon">;

/** 清單只需要這些欄位，不把逐時樣本送到瀏覽器 */
export function getUpcomingShowers(now: Date, city: City): UpcomingShower[] {
  return getUpcomingNights(now, city).map(
    ({ shower, peak, nightStart, best, isRadiantNeverUp, moon }) => ({
      id: shower.id,
      peak,
      nightStart,
      best,
      isRadiantNeverUp,
      moon,
    }),
  );
}

export interface TonightShower {
  id: MeteorShower["id"];
  best: ShowerNight["best"];
  // 今晚就是這一場最好的一晚
  isBestNight: boolean;
}

/** 今晚活動中顆數最多的流星雨；都不在活動期間時為 null。日出之前，今晚仍是前一晚 */
export function getTonightShower(
  now: Date,
  city: City,
  showers: UpcomingShower[],
): TonightShower | null {
  const nightStart = getLatestNoon(getAfternoon(getTonightDate(now, city), city), city);
  const [most] = getActiveShowers(nightStart, city);
  if (!most) return null;
  const { id } = most.shower;
  const upcoming = showers.find((shower) => shower.id === id)!;
  return {
    id,
    best: most.best,
    isBestNight: upcoming.nightStart.getTime() === nightStart.getTime(),
  };
}
