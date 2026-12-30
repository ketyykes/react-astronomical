import { Body, Equator, Horizon, Observer } from "astronomy-engine";

import type { Eclipse, LunarEclipse } from "@/lib/astronomy/eclipse-catalog-builder";
import {
  getLocalEclipse,
  getVisibleLunarObscuration,
} from "@/lib/astronomy/eclipse-simulation.server";
import {
  getAdjacentEclipses,
  getNextVisibleLunarEclipse,
  getNextVisibleSolarEclipse,
} from "@/lib/astronomy/eclipses.server";
import { CITIES, type City, type CityId } from "@/lib/cities";
import {
  type EclipseType,
  type EclipseVisibility,
  getBestTime,
  getFullSeconds,
  getVisibility,
  isPeakHidden,
} from "@/lib/eclipse-format";
import { getGlobalContacts } from "@/lib/eclipse-map/besselian";
import { findEclipseMap } from "@/lib/eclipse-map/eclipse-map.server";
import { toWholeMinute } from "@/lib/format-time";

const MAX_ELSEWHERE_CITIES = 5;

export type EclipseSummary = EclipseType & { slug: string; peak: Date };

type Contact = "peak" | keyof LunarEclipse["contacts"];

/** 食的一個階段；rise 與 set 是天體在食的途中升起或落下 */
export interface EclipsePhase {
  id: Contact | "rise" | "set";
  time: Date;
  // 所選城市當時的仰角（度）；所選城市看不到這次食時為 null
  altitude: number | null;
  // 所選城市看得到的時段中最精彩的時刻
  isBest: boolean;
}

/** 所選城市看得到的情形 */
export interface EclipseView {
  type: EclipseType;
  visibility: Exclude<EclipseVisibility, "none">;
  // 看得到的時段中最大的遮蔽比例，可能小於全球的數值
  obscuration: number;
  begin: Date;
  best: Date;
  end: Date;
  // 天體在食的途中升起或落下，因此看不到開頭或結尾
  risesDuring: boolean;
  setsDuring: boolean;
  // 看得到的全食或環食長度，沒有時為 0
  fullSeconds: number;
  altitude: number;
  azimuth: number;
}

export interface CityVisibility {
  id: CityId;
  timeZone: string;
  visibility: EclipseVisibility;
  obscuration: number;
  // 看不到時為 null
  time: Date | null;
}

export type EclipseFacts =
  | {
      type: "solar";
      latitude: number;
      longitude: number;
      durationSeconds?: number;
      obscuration: number;
    }
  | {
      type: "lunar";
      totalSeconds: number;
      partialSeconds: number;
      penumbralSeconds: number;
      obscuration: number;
    };

function getSummary({ type, kind, slug, peak }: Eclipse): EclipseSummary {
  // type 與 kind 的組合來自同一筆資料，展開後 TypeScript 無法保留兩者的對應
  return { ...({ type, kind } as EclipseType), slug, peak: toWholeMinute(peak) };
}

// 仰角與方位角（度）；仰角含大氣折射，與資料檔判斷日出日落的方式一致
function getPosition(type: Eclipse["type"], date: Date, city: City) {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const body = type === "solar" ? Body.Sun : Body.Moon;
  const { ra, dec } = Equator(body, date, observer, true, true);
  const { altitude, azimuth } = Horizon(date, observer, ra, dec, "normal");
  return { altitude, azimuth };
}

function getSeconds(begin?: string, end?: string): number {
  if (!begin || !end) {
    return 0;
  }
  return (Date.parse(end) - Date.parse(begin)) / 1000;
}

function getView(eclipse: Eclipse, city: City): EclipseView | null {
  const cityView = eclipse.cities[city.id];
  const visibility = getVisibility(eclipse, city.id);
  if (!cityView || visibility === "none") {
    return null;
  }

  const { visibleBegin, visibleEnd } = cityView;
  const best = toWholeMinute(getBestTime(eclipse, city.id));
  const common = {
    visibility,
    begin: toWholeMinute(visibleBegin),
    best,
    end: toWholeMinute(visibleEnd),
    ...getPosition(eclipse.type, best, city),
  };

  if (eclipse.type === "solar") {
    const view = eclipse.cities[city.id]!;
    return {
      ...common,
      type: { type: "solar", kind: view.kind },
      obscuration: view.obscuration,
      risesDuring: visibleBegin > view.begin,
      setsDuring: visibleEnd < view.end,
      fullSeconds: getFullSeconds(view, view),
    };
  }

  const { contacts, kind } = eclipse;
  return {
    ...common,
    type: { type: "lunar", kind },
    obscuration: getVisibleLunarObscuration(eclipse, city.id),
    risesDuring: visibleBegin > (contacts.partialBegin ?? contacts.penumbralBegin),
    setsDuring: visibleEnd < (contacts.partialEnd ?? contacts.penumbralEnd),
    fullSeconds: getFullSeconds(contacts, cityView),
  };
}

/** 當地看不到的日食列出全球的起訖，看直播時可以對照 */
function getGlobalTimes({ slug, kind }: Eclipse): Partial<Record<Contact, string>> {
  const map = findEclipseMap(slug);
  if (!map) return {};
  const { partial, central } = getGlobalContacts(map.elements, kind !== "partial");
  const toIso = (time: number) => new Date(time).toISOString();
  return {
    partialBegin: toIso(partial.begin),
    totalBegin: central ? toIso(central.begin) : undefined,
    totalEnd: central ? toIso(central.end) : undefined,
    partialEnd: toIso(partial.end),
  };
}

function getPhases(eclipse: Eclipse, city: City, view: EclipseView | null): EclipsePhase[] {
  const times: Partial<Record<EclipsePhase["id"], string>> = {};
  if (eclipse.type === "lunar") {
    Object.assign(times, eclipse.contacts, { peak: eclipse.peak });
  } else {
    const solarView = eclipse.cities[city.id];
    if (solarView) {
      times.partialBegin = solarView.begin;
      times.totalBegin = solarView.totalBegin;
      times.totalEnd = solarView.totalEnd;
      times.partialEnd = solarView.end;
    } else {
      Object.assign(times, getGlobalTimes(eclipse));
    }
    // 當地食甚在地平線下時，改由日出或日落那一列說明
    if (!solarView || !isPeakHidden(solarView)) {
      times.peak = solarView?.peak ?? eclipse.peak;
    }
  }
  if (view?.risesDuring) {
    times.rise = view.begin.toISOString();
  }
  if (view?.setsDuring) {
    times.set = view.end.toISOString();
  }

  return Object.entries(times)
    .filter((entry): entry is [EclipsePhase["id"], string] => entry[1] !== undefined)
    .map(([id, iso]) => {
      const time = toWholeMinute(iso);
      return {
        id,
        time,
        altitude: view && getPosition(eclipse.type, time, city).altitude,
        isBest: time.getTime() === view?.best.getTime(),
      };
    })
    .sort((a, b) => a.time.getTime() - b.time.getTime());
}

function getCityVisibilities(eclipse: Eclipse): CityVisibility[] {
  return CITIES.map(({ id, timeZone }) => {
    const visibility = getVisibility(eclipse, id);
    return {
      id,
      timeZone,
      visibility,
      obscuration:
        eclipse.type === "solar" ? (eclipse.cities[id]?.obscuration ?? 0) : eclipse.obscuration,
      time: visibility === "none" ? null : toWholeMinute(getBestTime(eclipse, id)),
    };
  });
}

export type ElsewhereSight = "same" | "partial" | "mixed";

/** 全食帶與環食帶很窄，看得到的城市多半只有日偏食，要說清楚才不會誤會 */
function getSight(eclipse: Eclipse, visible: CityVisibility[]): ElsewhereSight {
  if (eclipse.type === "lunar" || eclipse.kind === "partial") {
    return "same";
  }
  const partialCount = visible.filter(({ visibility }) => visibility === "partial").length;
  if (partialCount === 0) {
    return "same";
  }
  return partialCount === visible.length ? "partial" : "mixed";
}

/** 看得到的城市中，每個時區挑看得最完整的一個，避免整串都是鄰近的城市 */
function getElsewhere(eclipse: Eclipse, cities: CityVisibility[]) {
  const visible = cities.filter(({ visibility }) => visibility !== "none");
  const sorted = visible.sort(
    (a, b) =>
      b.obscuration - a.obscuration ||
      Number(b.visibility === "all") - Number(a.visibility === "all"),
  );
  const picked = sorted.filter(
    (city, index) => sorted.findIndex(({ timeZone }) => timeZone === city.timeZone) === index,
  );
  return {
    count: visible.length,
    sight: getSight(eclipse, visible),
    ids: picked.slice(0, MAX_ELSEWHERE_CITIES).map(({ id }) => id),
  };
}

function getFacts(eclipse: Eclipse): EclipseFacts | null {
  if (eclipse.type === "solar") {
    if (!eclipse.greatest) {
      return null;
    }
    // 有些環食在路徑兩端比食甚地點更久
    const longest = findEclipseMap(eclipse.slug)?.path?.longest;
    return {
      type: "solar",
      ...eclipse.greatest,
      durationSeconds: longest?.durationSeconds ?? eclipse.greatest.durationSeconds,
    };
  }
  const { contacts, obscuration } = eclipse;
  return {
    type: "lunar",
    totalSeconds: getSeconds(contacts.totalBegin, contacts.totalEnd),
    partialSeconds: getSeconds(contacts.partialBegin, contacts.partialEnd),
    penumbralSeconds: getSeconds(contacts.penumbralBegin, contacts.penumbralEnd),
    obscuration,
  };
}

// 日月食從頭到尾最長約 6 個多小時，食甚後過了這麼久，全球都結束了
const ECLIPSE_HALF_MS = 3.5 * 3_600_000;

/** 所選城市看不到這次或已經過了時，之後第一次看得到的同一類食；資料到 2050 年，沒有時為 null */
function getNextVisible(eclipse: Eclipse, city: City, now: Date) {
  // 過去的食從現在找，才不會說已經過去的那次是下一次
  const from = new Date(Math.max(Date.parse(eclipse.peak), now.getTime()));
  const next =
    eclipse.type === "solar"
      ? getNextVisibleSolarEclipse(from, city.id)
      : getNextVisibleLunarEclipse(from, city.id);
  return next && { eclipse: getSummary(next), localType: getLocalEclipse(next, city.id) };
}

/** 專頁需要的全部資料，時刻與仰角以所選城市為準 */
export function getEclipseDetails(eclipse: Eclipse, city: City, now = new Date()) {
  const { previous, next } = getAdjacentEclipses(eclipse.slug);
  const view = getView(eclipse, city);
  const cities = getCityVisibilities(eclipse);
  const isPast = now.getTime() > Date.parse(eclipse.peak) + ECLIPSE_HALF_MS;

  return {
    eclipse: getSummary(eclipse),
    view,
    phases: getPhases(eclipse, city, view),
    cities,
    elsewhere: getElsewhere(eclipse, cities),
    facts: getFacts(eclipse),
    isPast,
    nextVisible: view && !isPast ? null : getNextVisible(eclipse, city, now),
    previous: previous && getSummary(previous),
    next: next && getSummary(next),
  };
}
