import { Body, Observer, SearchAltitude } from "astronomy-engine";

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
import {
  getNotableApproaches,
  type MoonApproach,
  getNightDate,
} from "@/lib/astronomy/moon-neighbors.server";
import { isSuperMoon } from "@/lib/astronomy/moon-year.server";
import { getQuarters } from "@/lib/astronomy/moon.server";
import {
  type ConjunctionRecord,
  getPlanetEvents,
  type PlanetEvent,
} from "@/lib/astronomy/planet-events.server";
import { getSinglePlanetNight } from "@/lib/astronomy/planets.server";
import { DARK_SKY_SUN_ALTITUDE, getLatestNoon, toMinute } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getBestTime } from "@/lib/eclipse-format";
import { getLocalDate, toWholeMinute } from "@/lib/format-time";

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
    | {
        type: "conjunction";
        id: string;
        planets: ConjunctionRecord["planets"];
        // 最接近時的角距（度）；觀賞時可能已稍微分開
        separation: number;
        // 觀賞的時刻，以及當時較低那顆行星的位置
        bestTime: Date;
        altitude: number;
        azimuth: number;
        // 清晨看為 true，傍晚看為 false
        isMorning: boolean;
      }
    | {
        type: "opposition";
        id: string;
        planet: "jupiter" | "saturn";
        magnitude: number;
      }
    | { type: "marsOpposition"; id: string; magnitude: number }
    | { type: "fullMoon"; id: string; isSuper: boolean }
    // time 是那個城市看得到時最靠近的一刻
    | ({ type: "moonApproach"; id: string } & Pick<MoonApproach, "planet" | "separation" | "side">)
  );

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// 相合與月亮靠近行星，在觀賞時刻前後各留的時間
const CONJUNCTION_VIEW_MARGIN = HOUR / 2;
// 依筆數查詢時，每次往後多算的期間
const STEP = 31 * DAY;
// 事件起訖與它的極大（或滿月）時刻最多相差的期間
const MARGIN = 3 * DAY;
// 流星雨與行星天象的觀賞時段，最早在極大（或相合、衝）前、最晚在其後不到 2 天。
// 流星雨的觀賞夜離極大最多一天半，行星天象的觀賞時刻離相合或衝最多約一天
const VIEW_SPAN = 2 * DAY;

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
    return [
      {
        type: eclipse.type === "solar" ? "solarEclipse" : "lunarEclipse",
        id: eclipse.slug,
        time: toWholeMinute(getBestTime(eclipse, city.id)),
        begin: toWholeMinute(view.visibleBegin),
        end: toWholeMinute(view.visibleEnd),
        path: `/eclipses/${eclipse.slug}`,
        eclipse,
      },
    ];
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

// 滿月該在哪一夜看：time 在夜間時就是當夜，在白天時是當天晚上。回傳天黑與天亮的時刻
function getDarkNight(time: Date, city: City): { begin: Date; end: Date } {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const search = (direction: 1 | -1, from: Date) =>
    // 天亮逐日變晚的季節，下一次天亮可能在 24 小時又幾分鐘後，因此找 2 天
    toMinute(SearchAltitude(Body.Sun, observer, direction, from, 2, DARK_SKY_SUN_ALTITUDE));

  const end = search(1, time);
  const begin = end && search(-1, getLatestNoon(end, city));
  if (!begin) {
    throw new Error(`${city.id} 在 ${time.toISOString()} 前後沒有天黑`);
  }
  return { begin, end };
}

// 看得到的行星相合、木星衝與土星衝；其餘行星大事只列在行星頁，火星衝另外處理
function getPlanetSkyEvent(event: PlanetEvent, city: City): SkyEvent | null {
  if (event.type === "elongation" || !event.view.isVisible) {
    return null;
  }
  const { type, time } = event;
  const date = time.toISOString().slice(0, 10);
  // 時刻在清晨時，屬於前一天開始的那一晚
  const best = event.type === "conjunction" ? event.view.bestTime : event.view.start;
  const path = `/planets?date=${getNightDate(best.getTime(), city)}`;

  if (event.type === "conjunction") {
    const { planets, separation, view } = event;
    const { bestTime, altitude, azimuth, isMorning } = view;
    return {
      type: "conjunction",
      id: `${planets.join("-")}-${type}-${date}`,
      time,
      begin: new Date(bestTime.getTime() - CONJUNCTION_VIEW_MARGIN),
      end: new Date(bestTime.getTime() + CONJUNCTION_VIEW_MARGIN),
      path,
      planets,
      separation,
      bestTime,
      altitude,
      azimuth,
      isMorning,
    };
  }

  const { planet, view } = event;
  if (planet !== "jupiter" && planet !== "saturn") {
    return null;
  }
  return {
    type: "opposition",
    id: `${planet}-${type}-${date}`,
    time,
    begin: view.start,
    end: view.end,
    path,
    planet,
    magnitude: view.magnitude,
  };
}

interface Candidate {
  // 流星雨極大、行星相合或衝的時刻
  time: Date;
  // 不值得列出時為 null
  getEvent: () => SkyEvent | null;
}

// 時刻在 (after, to] 之間的流星雨與行星天象，依時間排序。觀賞時段很耗 CPU，取用到該項時才計算
function* getCandidates(after: Date, to: Date, city: City): Generator<Candidate> {
  function* getPlanetCandidates(start: Date, end: Date): Generator<Candidate> {
    // getPlanetEvents 包含起點，加 1 毫秒避免重複
    for (const event of getPlanetEvents(new Date(start.getTime() + 1), end, city)) {
      yield { time: event.time, getEvent: () => getPlanetSkyEvent(event, city) };
    }
  }

  let searched = after;
  for (const shower of getShowerPeaks(after, to)) {
    yield* getPlanetCandidates(searched, shower.peak);
    yield { time: shower.peak, getEvent: () => getShowerEvent(shower, city) };
    searched = shower.peak;
  }
  yield* getPlanetCandidates(searched, to);
}

// 兩次火星衝相隔約 780 天，時間表最多只會用到最近的一次
function getMarsOppositionEvents(after: Date, city: City): SkyEvent[] {
  const [{ time, magnitude }] = getNextOppositions(after, 1);
  const view = getSinglePlanetNight("mars", time, city);
  if (!view.isVisible) {
    return [];
  }
  return [
    {
      type: "marsOpposition",
      id: `mars-opposition-${time.toISOString().slice(0, 10)}`,
      time,
      begin: view.start,
      end: view.end,
      path: "/mars",
      magnitude,
    },
  ];
}

// 滿月時刻在 after 至 to 之間的滿月
function getFullMoonEvents(after: Date, to: Date, city: City): SkyEvent[] {
  const events: SkyEvent[] = [];
  for (const { index, name, time } of getQuarters(after)) {
    if (time > to) break;
    if (name !== "full") continue;
    events.push({
      type: "fullMoon",
      id: `full-moon-${time.toISOString().slice(0, 10)}`,
      time,
      ...getDarkNight(time, city),
      path: `/moon?date=${getLocalDate(time, city.timeZone)}`,
      isSuper: isSuperMoon(index),
    });
  }
  return events;
}

// after 至 to 之間，月亮特別靠近行星的時刻
function getMoonApproachEvents(after: Date, to: Date, city: City): SkyEvent[] {
  return getNotableApproaches(after, to, city).map(({ planet, date, time, separation, side }) => ({
    type: "moonApproach",
    id: `moon-${planet}-${date}`,
    time,
    begin: new Date(time.getTime() - CONJUNCTION_VIEW_MARGIN),
    end: new Date(time.getTime() + CONJUNCTION_VIEW_MARGIN),
    path: `/moon?date=${date}`,
    planet,
    separation,
    side,
  }));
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
  const events = [...getEclipseEvents(city), ...getMarsOppositionEvents(searched, city)];
  let horizon = "until" in options ? options.until : new Date(from.getTime() + STEP);

  for (;;) {
    const to = new Date(horizon.getTime() + MARGIN);
    events.push(...getFullMoonEvents(searched, to, city));
    // 包含起點，加 1 毫秒避免和前一段重複
    events.push(...getMoonApproachEvents(new Date(searched.getTime() + 1), to, city));

    // 早已結束的不必算觀賞時段
    const after = new Date(Math.max(searched.getTime(), from.getTime() - VIEW_SPAN));
    for (const candidate of getCandidates(after, to, city)) {
      if ("count" in options) {
        // 這一項與之後的項目最早從此時開始；更早開始的已湊滿筆數就不必再算
        const earliest = new Date(candidate.time.getTime() - VIEW_SPAN);
        const settled = selectEvents(events, from, earliest);
        if (settled.length >= options.count) {
          return settled.slice(0, options.count);
        }
      }
      const event = candidate.getEvent();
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
