import { getLocalEclipse } from "@/lib/astronomy/eclipse-simulation.server";
import type { MeteorShowerId } from "@/lib/astronomy/meteor-showers";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import { getUpcomingEvents, type SkyEvent } from "@/lib/astronomy/upcoming-events.server";
import type { City } from "@/lib/cities";
import type { EclipseType } from "@/lib/eclipse-format";
import { getDaysBetween, getLocalDate } from "@/lib/format-time";

export type UpcomingItem = {
  id: string;
  path: string;
  // 流星雨為最佳時段的開始，相合為觀賞的時刻，行星衝為開始看得到的時刻，其他為最精彩的時刻
  time: Date;
  // 數字為距今天數
  when: "today" | "tonight" | "tomorrow" | number;
} & (
  | { type: "meteorShower"; id: MeteorShowerId; end: Date; rate: number }
  | (EclipseType & { obscuration: number })
  | {
      type: "conjunction";
      planets: [NakedEyePlanet, NakedEyePlanet];
      separation: number;
      azimuth: number;
      isMorning: boolean;
    }
  | { type: "opposition"; planet: NakedEyePlanet; magnitude: number; end: Date }
  | { type: "marsOpposition"; magnitude: number; end: Date }
  // isDaytime 表示滿月時刻在白天，要等當天晚上才看得到
  | { type: "fullMoon"; isDaytime: boolean; isSuper: boolean }
  | { type: "moonApproach"; planet: NakedEyePlanet; separation: number; isHidden: boolean }
);

function getWhen(
  event: SkyEvent,
  time: Date,
  now: Date,
  city: City,
  sunrise: Date | null,
): UpcomingItem["when"] {
  const days = getDaysBetween(getLocalDate(now, city.timeZone), getLocalDate(time, city.timeZone));

  if (event.type === "solarEclipse") {
    if (days <= 0) {
      return "today";
    }
  } else if (days <= 0 || (sunrise && event.begin < sunrise)) {
    // 日期已是明天、但在天亮前的，仍然是今晚
    return "tonight";
  }
  return days === 1 ? "tomorrow" : days;
}

function getDisplayTime(event: SkyEvent): Date {
  if (
    event.type === "meteorShower" ||
    event.type === "opposition" ||
    event.type === "marsOpposition"
  ) {
    return event.begin;
  }
  if (event.type === "conjunction") {
    return event.bestTime;
  }
  return event.time;
}

/** 首頁與嵌入小工具列出的接下來幾項天象；sunrise 為今晚結束的日出時刻 */
export function getUpcomingItems(
  now: Date,
  city: City,
  sunrise: Date | null,
  count: number,
): UpcomingItem[] {
  return getUpcomingEvents(now, city, { count }).map((event): UpcomingItem => {
    const time = getDisplayTime(event);
    const when = getWhen(event, time, now, city, sunrise);
    const base = { id: event.id, path: event.path, time, when };

    if (event.type === "meteorShower") {
      return { ...base, type: event.type, id: event.id, end: event.end, rate: event.rate };
    }
    if (event.type === "conjunction") {
      const { type, planets, separation, azimuth, isMorning } = event;
      return { ...base, type, planets, separation, azimuth, isMorning };
    }
    if (event.type === "opposition") {
      const { type, planet, magnitude, end } = event;
      return { ...base, type, planet, magnitude, end };
    }
    if (event.type === "marsOpposition") {
      return { ...base, type: event.type, magnitude: event.magnitude, end: event.end };
    }
    if (event.type === "moonApproach") {
      const { type, planet, separation, side } = event;
      return { ...base, type, planet, separation, isHidden: side === null };
    }
    if (event.type === "fullMoon") {
      return {
        ...base,
        type: event.type,
        isDaytime: event.time < event.begin,
        isSuper: event.isSuper,
      };
    }
    return { ...base, ...getLocalEclipse(event.eclipse, city.id) };
  });
}
