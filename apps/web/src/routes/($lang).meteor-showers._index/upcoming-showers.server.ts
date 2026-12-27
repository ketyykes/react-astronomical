import { METEOR_SHOWERS, type MeteorShower } from "@/lib/astronomy/meteor-showers";
import {
  getNextPeak,
  getShowerNight,
  type ShowerNight,
} from "@/lib/astronomy/meteor-showers.server";
import type { City } from "@/lib/cities";

const DAY = 86_400_000;
// 觀賞夜最晚在極大後一天多結束，往前多找幾天才不會漏掉還看得到的那一場
const LOOKBACK = 3 * DAY;
// 樣本每 30 分鐘一筆，最後一筆再過半小時內就日出
const SAMPLE_INTERVAL = DAY / 48;

export type UpcomingShower = Pick<MeteorShower, "id" | "zhr" | "zhrRange"> &
  Pick<ShowerNight, "peak" | "best" | "moon"> & {
    // 沒有最佳時段時用來區分原因
    isRadiantNeverUp: boolean;
  };

// 觀賞夜尚未結束的那一次極大
function getUpcomingNight(shower: MeteorShower, now: Date, city: City): ShowerNight {
  const peak = getNextPeak(shower, new Date(now.getTime() - LOOKBACK));
  const night = getShowerNight(shower, peak, city);
  if (night.samples.at(-1)!.time.getTime() + SAMPLE_INTERVAL > now.getTime()) {
    return night;
  }
  const nextPeak = getNextPeak(shower, new Date(peak.getTime() + DAY));
  return getShowerNight(shower, nextPeak, city);
}

/** 每場流星雨在所選城市下一次的觀賞條件，依極大時間排序 */
export function getUpcomingShowers(now: Date, city: City): UpcomingShower[] {
  return METEOR_SHOWERS.map((shower) => {
    const { peak, best, moon, samples } = getUpcomingNight(shower, now, city);
    const { id, zhr, zhrRange } = shower;
    const isRadiantNeverUp = samples.every((sample) => sample.radiantAltitude <= 0);
    return { id, zhr, zhrRange, peak, best, moon, isRadiantNeverUp };
  }).sort((a, b) => a.peak.getTime() - b.peak.getTime());
}
