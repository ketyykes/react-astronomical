import { getLocalEclipse } from "@/lib/astronomy/eclipse-simulation.server";
import type { MeteorShowerId } from "@/lib/astronomy/meteor-showers";
import { getUpcomingEvents, type SkyEvent } from "@/lib/astronomy/upcoming-events.server";
import type { City } from "@/lib/cities";
import type { EclipseType } from "@/lib/eclipse-format";
import { getDaysBetween, getLocalDate } from "@/lib/format-time";

const ITEM_COUNT = 5;

export type UpcomingItem = {
  path: string;
  // 流星雨為最佳時段的開始，其他為最精彩的時刻
  time: Date;
  // 數字為距今天數
  when: "today" | "tonight" | "tomorrow" | number;
} & (
  | { type: "meteorShower"; id: MeteorShowerId; end: Date; rate: number }
  | (EclipseType & { obscuration: number })
  | { type: "marsOpposition"; magnitude: number }
  // isDaytime 表示滿月時刻在白天，要等當天晚上才看得到
  | { type: "fullMoon"; isDaytime: boolean }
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

/** 首頁列出的接下來幾項天象；sunrise 為今晚結束的日出時刻 */
export function getUpcomingItems(now: Date, city: City, sunrise: Date | null): UpcomingItem[] {
  return getUpcomingEvents(now, city, { count: ITEM_COUNT }).map((event): UpcomingItem => {
    const time = event.type === "meteorShower" ? event.begin : event.time;
    const base = { path: event.path, time, when: getWhen(event, time, now, city, sunrise) };

    if (event.type === "meteorShower") {
      return { ...base, type: event.type, id: event.id, end: event.end, rate: event.rate };
    }
    if (event.type === "marsOpposition") {
      return { ...base, type: event.type, magnitude: event.magnitude };
    }
    if (event.type === "fullMoon") {
      return { ...base, type: event.type, isDaytime: event.time < event.begin };
    }
    return { ...base, ...getLocalEclipse(event.eclipse, city.id) };
  });
}
