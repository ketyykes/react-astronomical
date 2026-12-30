import paradesData from "@/lib/astronomy/planet-parades.json";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";

/** 連續幾天看得到的是同一組行星 */
export interface ParadeSegment {
  // 看得到的當地日期；清晨的是當天早上
  start: string;
  end: string;
  planets: NakedEyePlanet[];
  // 同時在天上最久的一次；night 是那一晚開始的日期，時刻是 ISO 字串
  best: { night: string; start: string; end: string };
}

/** 連續的一段期間；傍晚與清晨分開算 */
export interface ParadeRecord {
  session: "evening" | "morning";
  segments: ParadeSegment[];
  // 最後一天結束的時刻
  lastEnd: string;
}

/** 五顆到齊的那幾天裡最久的一次；往往不到 5 分鐘，所以不一定在 ParadeRecord 裡 */
export interface CompleteParade {
  session: ParadeRecord["session"];
  // 看得到的當地日期；清晨的是當天早上
  date: string;
  // 那一晚開始的日期
  night: string;
  start: string;
  end: string;
}

export interface CityParades {
  parades: ParadeRecord[];
  complete: CompleteParade[];
}

const PARADES = paradesData as Record<string, CityParades>;

/** 所選城市還沒結束的行星連珠，與下一次五顆到齊；資料到 2035 年底 */
export function getPlanetParades(now: Date, city: City, count: number) {
  const { parades, complete } = PARADES[city.id];
  const isUpcoming = (time: string) => Date.parse(time) > now.getTime();
  return {
    parades: parades.filter(({ lastEnd }) => isUpcoming(lastEnd)).slice(0, count),
    complete: complete.find(({ end }) => isUpcoming(end)) ?? null,
  };
}

export type PlanetParades = ReturnType<typeof getPlanetParades>;
