import { getMoonApproaches } from "@/lib/astronomy/moon-neighbors.server";
import { getMoonPhase } from "@/lib/astronomy/moon-times.server";
import { toLocalMoment } from "@/lib/astronomy/sky-time";
import type { City } from "@/lib/cities";

const COUNT = 6;
// 一年裡一定不只 6 次
const SPAN = 366 * 86_400_000;

/** 接下來幾次月亮靠近行星，附上月亮的照亮比例與星圖頁用的當地時刻 */
export function getNextApproaches(now: Date, city: City) {
  return getMoonApproaches(now, new Date(now.getTime() + SPAN), city)
    .slice(0, COUNT)
    .map((approach) => ({
      ...approach,
      illumination: getMoonPhase(approach.time.getTime()).illumination,
      moment: toLocalMoment(approach.time.getTime(), city.timeZone),
    }));
}

export type NextApproach = ReturnType<typeof getNextApproaches>[number];
