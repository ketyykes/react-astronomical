import type {
  CityParades,
  CompleteParade,
  ParadeRecord,
  ParadeSegment,
} from "@/lib/astronomy/planet-parades.server";
import { getPlanetNight, getPlanetPosition } from "@/lib/astronomy/planets.server";
import {
  getAfternoon,
  MIN_PLANET_ALTITUDE,
  MIN_PLANET_DURATION,
  type NakedEyePlanet,
} from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import { CITIES, type City } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";

// 三顆幾乎每年都有，四顆以上才算
const MIN_PARADE_PLANETS = 4;
const ALL_PLANETS = ["mercury", "venus", "mars", "jupiter", "saturn"] as const;
const TWILIGHT_MINUTES = 90;
const MINUTE = 60_000;
const FIRST_NIGHT = "2026-12-01";
const LAST_NIGHT = "2035-12-31";

interface Gathering {
  planets: NakedEyePlanet[];
  start: Date;
  end: Date;
}

/** 那一晚同時在天上最多顆、其次最久的一段；不到四顆或太短時為 null */
function getGathering(date: string, city: City): Gathering | null {
  const night = getPlanetNight(getAfternoon(date, city), city);
  const windows = night.planets.flatMap((planet) =>
    planet.isVisible && planet.equipment === "nakedEye"
      ? [{ id: planet.id as NakedEyePlanet, start: planet.start, end: planet.end }]
      : [],
  );
  if (windows.length < MIN_PARADE_PLANETS) return null;

  // 一段的起點一定是某顆行星升起的時刻
  const candidates = windows.flatMap(({ start }) => {
    const up = windows.filter((other) => other.start <= start && other.end > start);
    // 先列全部，再逐一拿掉最早落下的
    const sorted = [...up].sort((a, b) => b.end.getTime() - a.end.getTime());
    return sorted.map((_, index): Gathering => {
      const members = sorted.slice(0, index + 1);
      return {
        planets: windows.flatMap(({ id }) => (members.some((item) => item.id === id) ? [id] : [])),
        start,
        end: members.at(-1)!.end,
      };
    });
  });
  const getLength = ({ start, end }: Gathering) => end.getTime() - start.getTime();
  const [best] = candidates
    .filter(
      (item) => item.planets.length >= MIN_PARADE_PLANETS && getLength(item) >= MIN_PLANET_DURATION,
    )
    .sort((a, b) => b.planets.length - a.planets.length || getLength(b) - getLength(a));
  return best ?? null;
}

function findCityParades(city: City): ParadeRecord[] {
  const records: (ParadeRecord & { lastNight: string })[] = [];
  for (let night = FIRST_NIGHT; night <= LAST_NIGHT; night = addDays(night, 1)) {
    const gathering = getGathering(night, city);
    if (!gathering) continue;

    const { planets, start, end } = gathering;
    const day = getLocalDate(start, city.timeZone);
    // 日期仍是那一晚的，就是傍晚；過了午夜才開始的是清晨
    const session = day === night ? "evening" : "morning";
    const length = end.getTime() - start.getTime();
    const best = { night, start: start.toISOString(), end: end.toISOString() };
    const segment: ParadeSegment = { start: day, end: day, planets, best };

    const last = records.at(-1);
    if (!last || last.session !== session || addDays(last.lastNight, 1) !== night) {
      records.push({ session, segments: [segment], lastEnd: best.end, lastNight: night });
      continue;
    }
    last.lastNight = night;
    last.lastEnd = best.end;
    const current = last.segments.at(-1)!;
    if (current.planets.join() !== planets.join()) {
      last.segments.push(segment);
      continue;
    }
    current.end = day;
    if (length > Date.parse(current.best.end) - Date.parse(current.best.start)) current.best = best;
  }
  return records.map(({ session, segments, lastEnd }) => ({ session, segments, lastEnd }));
}

/**
 * 五顆到齊的那幾天裡最久的一次。五顆到齊往往不到 5 分鐘，因此 1 分鐘以上就算，由頁面寫出有多短。
 * 水星離太陽近，只會在天剛黑或快天亮時夠高
 */
function findComplete(city: City): CompleteParade[] {
  const records: (CompleteParade & { lastNight: string })[] = [];
  for (let night = FIRST_NIGHT; night <= LAST_NIGHT; night = addDays(night, 1)) {
    const { darkStart, darkEnd } = getPlanetNight(getAfternoon(night, city), city);
    if (!darkStart || !darkEnd) continue;

    for (const [session, first] of [
      ["evening", darkStart.getTime()],
      ["morning", darkEnd.getTime() - TWILIGHT_MINUTES * MINUTE],
    ] as const) {
      const times = Array.from(
        { length: TWILIGHT_MINUTES + 1 },
        (_, index) => first + index * MINUTE,
      ).filter((time) =>
        // 先看水星，多半不必再看其他的
        ALL_PLANETS.every(
          (id) => getPlanetPosition(id, new Date(time), city).altitude >= MIN_PLANET_ALTITUDE,
        ),
      );
      if (times.length < 2) continue;

      const record = {
        session,
        date: getLocalDate(new Date(times[0]), city.timeZone),
        night,
        start: new Date(times[0]).toISOString(),
        end: new Date(times.at(-1)!).toISOString(),
        lastNight: night,
      };
      const last = records.at(-1);
      if (last?.session !== session || addDays(last.lastNight, 1) !== night) {
        records.push(record);
        continue;
      }
      const getLength = ({ start, end }: CompleteParade) => Date.parse(end) - Date.parse(start);
      if (getLength(record) > getLength(last)) Object.assign(last, record);
      last.lastNight = night;
    }
  }
  return records.map(({ session, date, night, start, end }) => ({
    session,
    date,
    night,
    start,
    end,
  }));
}

/** 逐晚找出各城市的行星連珠，由 generate-planet-parades.ts 使用 */
export function findPlanetParades(): Record<string, CityParades> {
  return Object.fromEntries(
    CITIES.map((city) => [
      city.id,
      { parades: findCityParades(city), complete: findComplete(city) },
    ]),
  );
}
