import { SearchMoonPhase } from "astronomy-engine";

import type { Eclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { getAllEclipses } from "@/lib/astronomy/eclipses.server";
import { METEOR_SHOWERS, type MeteorShowerId } from "@/lib/astronomy/meteor-showers";
import {
  getPeakTime,
  getShowerNight,
  type MoonInterference,
} from "@/lib/astronomy/meteor-showers.server";
import type { City } from "@/lib/cities";

interface BaseEvent {
  // 最精彩的時刻
  time: Date;
  // 出門觀賞的起訖
  begin: Date;
  end: Date;
  // 不含語系前綴的站內路徑
  path: string;
}

export type SkyEvent = BaseEvent &
  (
    | { type: "solarEclipse" | "lunarEclipse"; id: string; eclipse: Eclipse }
    | {
        type: "meteorShower";
        id: MeteorShowerId;
        // 極大時刻的 UTC 年份，與 id 合起來區分各年的同一場流星雨
        year: number;
        rate: number;
        interference: MoonInterference;
      }
    | { type: "fullMoon"; id: string }
  );

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// 依筆數查詢時，每次往後多算的期間
const STEP = 31 * DAY;
// 事件起訖與它的極大（或滿月）時刻最多相差的期間
const MARGIN = 3 * DAY;

// 該城市看得到的日食與本影月食
function getEclipseEvents(city: City): SkyEvent[] {
  return getAllEclipses().flatMap((eclipse): SkyEvent[] => {
    if (eclipse.kind === "penumbral") {
      return [];
    }
    const view = eclipse.cities[city.id];
    if (!view) {
      return [];
    }
    const begin = new Date(view.visibleBegin);
    const end = new Date(view.visibleEnd);
    let type: "solarEclipse" | "lunarEclipse" = "solarEclipse";
    let time: Date;

    if ("peak" in view) {
      time = new Date(view.peak);
    } else {
      // 月食取食甚；食甚時月亮在地平線下則取最接近的可見時刻
      type = "lunarEclipse";
      const peak = Date.parse(eclipse.peak);
      time = new Date(Math.min(Math.max(peak, begin.getTime()), end.getTime()));
    }
    const path = `/eclipses/${eclipse.slug}`;
    return [{ type, id: eclipse.slug, time, begin, end, path, eclipse }];
  });
}

// 極大時刻在 (after, to] 之間的流星雨；整夜看不到任何流星者不列
function getShowerEvents(after: Date, to: Date, city: City): SkyEvent[] {
  const events: SkyEvent[] = [];

  for (let year = after.getUTCFullYear(); year <= to.getUTCFullYear(); year++) {
    for (const shower of METEOR_SHOWERS) {
      const peak = getPeakTime(shower, year);
      if (peak <= after || peak > to) {
        continue;
      }
      const { best } = getShowerNight(shower, peak, city);
      if (best) {
        events.push({
          type: "meteorShower",
          id: shower.id,
          year,
          time: peak,
          begin: best.from,
          end: best.to,
          path: `/meteor-showers/${shower.id}`,
          rate: best.rate,
          interference: best.interference,
        });
      }
    }
  }
  return events;
}

// 滿月時刻在 after 至 to 之間的滿月
function getFullMoonEvents(after: Date, to: Date): SkyEvent[] {
  const events: SkyEvent[] = [];
  let found = SearchMoonPhase(180, after, 40);

  while (found && found.date <= to) {
    const time = found.date;
    events.push({
      type: "fullMoon",
      id: `full-moon-${time.toISOString().slice(0, 10)}`,
      time,
      begin: time,
      end: new Date(time.getTime() + HOUR),
      path: "/moon",
    });
    // 兩次滿月相隔約 29.5 天
    found = SearchMoonPhase(180, new Date(time.getTime() + 20 * DAY), 40);
  }
  return events;
}

// 尚未結束的天象，依開始觀賞的時間排序。count 取前幾筆；until 取該時刻（含）前開始的全部
export function getUpcomingEvents(
  from: Date,
  city: City,
  options: { count: number } | { until: Date },
): SkyEvent[] {
  const events = getEclipseEvents(city);
  let searched = new Date(from.getTime() - MARGIN);
  let horizon = "until" in options ? options.until : new Date(from.getTime() + STEP);

  for (;;) {
    const to = new Date(horizon.getTime() + MARGIN);
    events.push(...getShowerEvents(searched, to, city), ...getFullMoonEvents(searched, to));
    searched = to;

    const upcoming = events
      .filter((event) => event.end > from && event.begin <= horizon)
      .sort((a, b) => a.begin.getTime() - b.begin.getTime());

    if ("until" in options) {
      return upcoming;
    }
    if (upcoming.length >= options.count) {
      return upcoming.slice(0, options.count);
    }
    horizon = new Date(horizon.getTime() + STEP);
  }
}
