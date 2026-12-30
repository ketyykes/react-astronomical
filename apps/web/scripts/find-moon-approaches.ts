import {
  type ApproachRecord,
  getMoonNeighbors,
  MAX_APPROACH_SEPARATION,
  MOON_SIDES,
} from "@/lib/astronomy/moon-neighbors.server";
import { PLANETS } from "@/lib/astronomy/sky-frame";
import { addDays } from "@/lib/calendar-date";
import { CITIES } from "@/lib/cities";

const FIRST_NIGHT = "2025-12-31";
const LAST_NIGHT = "2036-01-01";

/** 逐晚找出各城市的月亮靠近行星，由 generate-moon-approaches.ts 使用 */
export function findMoonApproaches(): Record<string, ApproachRecord[]> {
  return Object.fromEntries(
    CITIES.map((city) => {
      const records: ApproachRecord[] = [];
      let previous = new Map<string, number>();
      for (let date = FIRST_NIGHT; date <= LAST_NIGHT; date = addDays(date, 1)) {
        const current = new Map<string, number>();
        for (const { kind, id, time, separation, side } of getMoonNeighbors(date, city)) {
          if (kind !== "planet" || separation > MAX_APPROACH_SEPARATION) continue;
          const record: ApproachRecord = [
            PLANETS.indexOf(id),
            time.getTime() / 60_000,
            separation,
            side === null ? -1 : MOON_SIDES.indexOf(side),
          ];
          const last = previous.get(id);
          if (last === undefined) {
            current.set(id, records.push(record) - 1);
          } else {
            // 前一晚也看得到，留下比較近的
            if (record[2] < records[last][2]) records[last] = record;
            current.set(id, last);
          }
        }
        previous = current;
      }
      return [city.id, records.sort((a, b) => a[1] - b[1])];
    }),
  );
}
