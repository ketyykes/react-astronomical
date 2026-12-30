import type { LunarEclipse, SolarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { getEclipses } from "@/lib/astronomy/eclipses.server";
import {
  getLunarFestival,
  type LunarDate,
  type LunarFestival,
  toLunarDate,
} from "@/lib/astronomy/lunar-calendar";
import moonPhases from "@/lib/astronomy/moon-phases.json";
import { getQuarters } from "@/lib/astronomy/moon.server";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

const DAY = 86_400_000;

export interface MoonEvent<Eclipse> {
  time: Date;
  // YYYY-MM-DD，城市當地
  date: string;
  lunar: LunarDate;
  festival: LunarFestival | null;
  // 這一次的日食或月食；半影月食肉眼很難察覺，也列入
  eclipse: Eclipse | null;
}

export type NewMoon = MoonEvent<SolarEclipse>;

export interface FullMoon extends MoonEvent<LunarEclipse> {
  distanceKm: number;
  isSuper: boolean;
}

export interface MoonYear {
  // 依時間排列
  fullMoons: FullMoon[];
  newMoons: NewMoon[];
  // 離地球最近（看起來最大）與最遠的滿月
  largest: FullMoon;
  smallest: FullMoon;
  // 中秋節的日期，以及離它最近的滿月
  midAutumn: { date: string; fullMoon: FullMoon };
}

/** 滿月的距離，以及是不是超級月亮；只有 2026 到 2050 年的資料 */
const distances = new Map(
  moonPhases.fullMoons.distances.map((distanceKm, position) => [
    moonPhases.fullMoons.first + position * 4,
    { distanceKm, isSuper: moonPhases.fullMoons.supers.includes(position) },
  ]),
);

/** 這次滿月（getQuarters 的 index）是不是超級月亮；資料涵蓋的年份以外一律當作不是 */
export function isSuperMoon(index: number): boolean {
  return distances.get(index)?.isSuper ?? false;
}

/** 藍月：同一個月的第二次滿月 */
export function isBlueMoon(fullMoons: FullMoon[], index: number): boolean {
  return fullMoons[index - 1]?.date.slice(0, 7) === fullMoons[index].date.slice(0, 7);
}

function getMidAutumn(year: number): string {
  // 中秋都在 9 月 7 日到 10 月 8 日之間
  let date = `${year}-09-07`;
  while (getLunarFestival(toLunarDate(date)) !== "midAutumn") date = addDays(date, 1);
  return date;
}

/** 城市當地的一年裡，每一次滿月與新月；year 要在 FIRST_MOON_YEAR 到 LAST_MOON_YEAR 之間 */
export function getMoonYear(year: number, { timeZone }: City): MoonYear {
  // 跨年的朔望依城市當地日期歸在哪一年，前後多看一天
  const from = new Date(Date.UTC(year, 0, 1) - DAY);
  const to = new Date(Date.UTC(year + 1, 0, 1) + DAY);
  const eclipses = getEclipses(new Date(from.getTime() - DAY), new Date(to.getTime() + DAY));
  // 食甚和朔望最多差幾分鐘到一小時多
  const findEclipse = (time: Date) =>
    eclipses.find(({ peak }) => Math.abs(Date.parse(peak) - time.getTime()) < DAY / 2) ?? null;

  const fullMoons: FullMoon[] = [];
  const newMoons: NewMoon[] = [];
  for (const { index, name, time } of getQuarters(from)) {
    if (time >= to) break;
    const date = getLocalDate(time, timeZone);
    if (!date.startsWith(`${year}-`) || (name !== "full" && name !== "new")) continue;

    const lunar = toLunarDate(date);
    const event = { time, date, lunar, festival: getLunarFestival(lunar) };
    const eclipse = findEclipse(time);
    if (name === "full") {
      fullMoons.push({
        ...event,
        eclipse: eclipse?.type === "lunar" ? eclipse : null,
        ...distances.get(index)!,
      });
    } else {
      newMoons.push({ ...event, eclipse: eclipse?.type === "solar" ? eclipse : null });
    }
  }

  const midAutumn = getMidAutumn(year);
  const evening = Date.parse(midAutumn) + DAY / 2;
  return {
    fullMoons,
    newMoons,
    largest: fullMoons.reduce((a, b) => (b.distanceKm < a.distanceKm ? b : a)),
    smallest: fullMoons.reduce((a, b) => (b.distanceKm > a.distanceKm ? b : a)),
    midAutumn: {
      date: midAutumn,
      fullMoon: fullMoons.reduce((a, b) =>
        Math.abs(b.time.getTime() - evening) < Math.abs(a.time.getTime() - evening) ? b : a,
      ),
    },
  };
}
