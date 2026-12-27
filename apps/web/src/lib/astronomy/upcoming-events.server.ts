import { Body, Observer, SearchAltitude, SearchMoonPhase } from "astronomy-engine";

import type { Eclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import { getAllEclipses } from "@/lib/astronomy/eclipses.server";
import { getNextOppositions } from "@/lib/astronomy/mars.server";
import {
  METEOR_SHOWERS,
  type MeteorShower,
  type MeteorShowerId,
} from "@/lib/astronomy/meteor-showers";
import {
  getPeakTime,
  getShowerNight,
  type MoonInterference,
} from "@/lib/astronomy/meteor-showers.server";
import { DARK_SKY_SUN_ALTITUDE, getLatestNoon } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

interface BaseEvent {
  // 最精彩的時刻
  time: Date;
  // 出門觀賞的起訖
  begin: Date;
  end: Date;
  // 不含語系前綴的站內路徑，可能已有查詢參數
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
    | { type: "marsOpposition"; id: string; magnitude: number }
    | { type: "fullMoon"; id: string }
  );

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// 依筆數查詢時，每次往後多算的期間
const STEP = 31 * DAY;
// 事件起訖與它的極大（或滿月）時刻最多相差的期間
const MARGIN = 3 * DAY;
// 流星雨的觀賞時段最早在極大前、最晚在極大後不到 2 天（觀賞夜離極大最多一天半）
const SHOWER_SPAN = 2 * DAY;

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

interface ShowerPeak {
  shower: MeteorShower;
  year: number;
  peak: Date;
}

// 極大時刻在 (after, to] 之間的流星雨，依時間排序。只算極大時刻；耗 CPU 的觀賞夜留到需要時才算
function getShowerPeaks(after: Date, to: Date): ShowerPeak[] {
  const peaks: ShowerPeak[] = [];

  for (let year = after.getUTCFullYear(); year <= to.getUTCFullYear(); year++) {
    for (const shower of METEOR_SHOWERS) {
      const peak = getPeakTime(shower, year);
      if (peak > after && peak <= to) {
        peaks.push({ shower, year, peak });
      }
    }
  }
  return peaks.sort((a, b) => a.peak.getTime() - b.peak.getTime());
}

// 整夜看不到任何流星時回傳 null
function getShowerEvent({ shower, year, peak }: ShowerPeak, city: City): SkyEvent | null {
  const { best } = getShowerNight(shower, peak, city);
  if (!best) {
    return null;
  }
  return {
    type: "meteorShower",
    id: shower.id,
    year,
    time: peak,
    begin: best.from,
    end: best.to,
    path: `/meteor-showers/${shower.id}`,
    rate: best.rate,
    interference: best.interference,
  };
}

// 整夜可見的天象該在哪一夜看：time 在夜間時就是當夜，在白天時是當天晚上。回傳天黑與天亮的時刻
function getDarkNight(time: Date, city: City): { begin: Date; end: Date } {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const search = (direction: 1 | -1, from: Date) =>
    // 天亮逐日變晚的季節，下一次天亮可能在 24 小時又幾分鐘後，因此找 2 天
    SearchAltitude(Body.Sun, observer, direction, from, 2, DARK_SKY_SUN_ALTITUDE)?.date;

  const end = search(1, time);
  const begin = end && search(-1, getLatestNoon(end, city));
  if (!begin) {
    throw new Error(`${city.id} 在 ${time.toISOString()} 前後沒有天黑`);
  }
  return { begin, end };
}

// 兩次火星衝相隔約 780 天，時間表最多只會用到最近的一次
function getMarsOppositionEvent(after: Date, city: City): SkyEvent {
  const [{ time, magnitude }] = getNextOppositions(after, 1);
  return {
    type: "marsOpposition",
    id: `mars-opposition-${time.toISOString().slice(0, 10)}`,
    time,
    ...getDarkNight(time, city),
    path: "/mars",
    magnitude,
  };
}

// 滿月時刻在 after 至 to 之間的滿月
function getFullMoonEvents(after: Date, to: Date, city: City): SkyEvent[] {
  const events: SkyEvent[] = [];
  let found = SearchMoonPhase(180, after, 40);

  while (found && found.date <= to) {
    const time = found.date;
    events.push({
      type: "fullMoon",
      id: `full-moon-${time.toISOString().slice(0, 10)}`,
      time,
      ...getDarkNight(time, city),
      path: `/moon?month=${getLocalDate(time, city.timeZone).slice(0, 7)}`,
    });
    // 兩次滿月相隔約 29.5 天
    found = SearchMoonPhase(180, new Date(time.getTime() + 20 * DAY), 40);
  }
  return events;
}

// 在 from 之後才結束、且在 latest（含）前開始的天象，依開始觀賞的時間排序
function selectEvents(events: SkyEvent[], from: Date, latest: Date): SkyEvent[] {
  return events
    .filter((event) => event.end > from && event.begin <= latest)
    .sort((a, b) => a.begin.getTime() - b.begin.getTime());
}

// 尚未結束的天象，依開始觀賞的時間排序。count 取前幾筆；until 取該時刻（含）前開始的全部
export function getUpcomingEvents(
  from: Date,
  city: City,
  options: { count: number } | { until: Date },
): SkyEvent[] {
  let searched = new Date(from.getTime() - MARGIN);
  const events = [...getEclipseEvents(city), getMarsOppositionEvent(searched, city)];
  let horizon = "until" in options ? options.until : new Date(from.getTime() + STEP);

  for (;;) {
    const to = new Date(horizon.getTime() + MARGIN);
    events.push(...getFullMoonEvents(searched, to, city));

    for (const candidate of getShowerPeaks(searched, to)) {
      // 早已結束的不必算觀賞夜
      if (candidate.peak.getTime() + SHOWER_SPAN <= from.getTime()) {
        continue;
      }
      if ("count" in options) {
        // 這一場與之後的流星雨最早從此時開始；更早開始的已湊滿筆數就不必再算
        const earliest = new Date(candidate.peak.getTime() - SHOWER_SPAN);
        const settled = selectEvents(events, from, earliest);
        if (settled.length >= options.count) {
          return settled.slice(0, options.count);
        }
      }
      const event = getShowerEvent(candidate, city);
      if (event) {
        events.push(event);
      }
    }
    searched = to;

    const upcoming = selectEvents(events, from, horizon);

    if ("until" in options) {
      return upcoming;
    }
    if (upcoming.length >= options.count) {
      return upcoming.slice(0, options.count);
    }
    horizon = new Date(horizon.getTime() + STEP);
  }
}
