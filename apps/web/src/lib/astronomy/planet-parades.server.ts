import paradesData from "@/lib/astronomy/planet-parades.json";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";

/** 連續幾天看得到的是同一組行星；日期是看得到的當地日期，清晨的是當天早上 */
export interface ParadeSegment {
  start: string;
  end: string;
  planets: NakedEyePlanet[];
  // 同時在天上最久的一次；night 是那一晚開始的日期，時刻是 ISO 字串
  best: { night: string; start: string; end: string };
  // 最後一天結束的時刻
  lastEnd: string;
}

/** 四顆以上同時看得到的連續幾天；傍晚與清晨分開算 */
export interface ParadeRecord {
  session: "evening" | "morning";
  start: string;
  end: string;
  segments: ParadeSegment[];
}

/** 五顆到齊的每一天，1 分鐘以上就算；往往不到 5 分鐘，所以不一定在 ParadeRecord 裡 */
export interface CompleteParade {
  session: ParadeRecord["session"];
  date: string;
  night: string;
  start: string;
  end: string;
}

export interface CityParades {
  parades: ParadeRecord[];
  complete: CompleteParade[];
}

const PARADES = paradesData as Record<string, CityParades>;

/** 接下來連續幾天的五顆到齊裡，最久的一天 */
function getBestComplete(upcoming: CompleteParade[]): CompleteParade | null {
  const [first] = upcoming;
  if (!first) return null;
  const run = upcoming.filter(
    ({ night, session }, index) =>
      session === first.session && night === addDays(first.night, index),
  );
  const getLength = ({ start, end }: CompleteParade) => Date.parse(end) - Date.parse(start);
  return run.reduce((best, item) => (getLength(item) > getLength(best) ? item : best));
}

/** 所選城市還沒結束的行星連珠（含進行中），與下一次五顆到齊；資料到 2035 年底 */
export function getPlanetParades(now: Date, city: City, count: number) {
  const { parades, complete } = PARADES[city.id];
  const isUpcoming = (time: string) => Date.parse(time) > now.getTime();
  return {
    parades: parades
      .map((parade) => ({
        ...parade,
        segments: parade.segments.filter(({ lastEnd }) => isUpcoming(lastEnd)),
      }))
      .filter(({ segments }) => segments.length > 0)
      .slice(0, count),
    complete: getBestComplete(complete.filter(({ end }) => isUpcoming(end))),
  };
}

export type PlanetParades = ReturnType<typeof getPlanetParades>;
