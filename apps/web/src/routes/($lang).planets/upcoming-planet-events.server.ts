import { getPlanetEvents, type PlanetEvent } from "@/lib/astronomy/planet-events.server";
import { getNightStart } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";

const DAY = 86_400_000;
// 事件與當地觀賞時刻最多相差的天數
const MAX_VIEW_OFFSET_DAYS = 2;

// date 是在當地觀賞的時刻，看不到時為事件本身的時刻
export type UpcomingPlanetEvent = PlanetEvent & { date: Date };

function getViewingDate(event: PlanetEvent): Date {
  if (!event.view.isVisible) {
    return event.time;
  }
  // 衝以觀賞夜開始的那一天為準，不用可能已過午夜的最佳時刻
  return "start" in event.view ? event.view.start : event.view.bestTime;
}

/** 未來 12 個月的行星大事，依當地觀賞時刻排序；觀賞夜或事件當夜的日出後才移除 */
export function getUpcomingPlanetEvents(now: Date, city: City): UpcomingPlanetEvent[] {
  const nightStart = getNightStart(now, city);
  const from = new Date(nightStart.getTime() - MAX_VIEW_OFFSET_DAYS * DAY);
  const to = new Date(now);
  to.setUTCFullYear(to.getUTCFullYear() + 1);

  return [...getPlanetEvents(from, to, city)]
    .map((event) => ({ ...event, date: getViewingDate(event) }))
    .filter(({ date, time }) => date >= nightStart || time >= nightStart)
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}
