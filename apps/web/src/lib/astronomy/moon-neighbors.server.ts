import approachData from "@/lib/astronomy/moon-approaches.json";
import { getMoonNight } from "@/lib/astronomy/moon.server";
import type { NamedStarId } from "@/lib/astronomy/sky-chart.server";
import {
  getBodyPosition,
  getStarPosition,
  PLANETS,
  type SkyFrame,
} from "@/lib/astronomy/sky-frame";
import { createSkyFrame } from "@/lib/astronomy/sky-frame.server";
import { type SkyDirection, toUnitVector, type Vector3 } from "@/lib/astronomy/sky-geometry";
import { getNoonToNoon, toLocalMoment } from "@/lib/astronomy/sky-time";
import starData from "@/lib/astronomy/star-data.json";
import {
  DARK_SKY_SUN_ALTITUDE,
  MIN_PLANET_ALTITUDE,
  MIN_PLANET_DURATION,
  type NakedEyePlanet,
} from "@/lib/astronomy/tonight.server";
import { addDays } from "@/lib/calendar-date";
import type { City, CityId } from "@/lib/cities";

/** 從月亮看去，在哪一邊；以當時抬頭看到的上下左右為準 */
export const MOON_SIDES = [
  "above",
  "aboveRight",
  "right",
  "belowRight",
  "below",
  "belowLeft",
  "left",
  "aboveLeft",
] as const;
export type MoonSide = (typeof MOON_SIDES)[number];

/** 月亮旁邊的行星或亮星；兩者都看得到的時候，最靠近的那一刻 */
export type MoonNeighbor = {
  time: Date;
  // 從那個城市看，和月亮中心相距幾度；取到小數一位，各頁顯示的才會相同
  separation: number;
  // null 表示被月亮遮住（月掩星），time 在遮住的期間裡
  side: MoonSide | null;
} & ({ kind: "planet"; id: NakedEyePlanet } | { kind: "star"; id: NeighborStar });

export interface MoonApproach extends Pick<MoonNeighbor, "time" | "separation" | "side"> {
  planet: NakedEyePlanet;
  // 那一晚開始的日期（YYYY-MM-DD，城市當地），時刻可能在隔天凌晨
  date: string;
}

// 黃道附近的亮星，月亮才會靠近
type NeighborStar = Extract<NamedStarId, "aldebaran" | "pollux" | "regulus" | "spica" | "antares">;
const STARS = starData.namedStars.flatMap(([id, ra, dec]) =>
  ["aldebaran", "pollux", "regulus", "spica", "antares"].includes(id as string)
    ? [{ id: id as NeighborStar, ra: ra as number, dec: dec as number }]
    : [],
);

/** 伸直手臂，一個拳頭大約 10 度；再遠就不覺得在旁邊 */
export const MAX_NEIGHBOR_SEPARATION = 10;
/** 清單只列比較近的 */
export const MAX_APPROACH_SEPARATION = 8;
// 首頁預告、整年天象與行事曆只列特別近的，才不會擠掉其他天象
const MAX_EVENT_SEPARATION = 3;
// 月亮很亮，低一點也看得到
const MIN_MOON_ALTITUDE = 5;
// 從地面看和從地心看，最多差 1 度
const MAX_PARALLAX = 1;
const MOON_RADIUS_KM = 1737.4;
const EARTH_RADIUS_KM = 6378.14;
const KM_PER_AU = 149_597_870.7;
// 月亮在正午到午夜之間大約移動的角度，最多 8 度
const MAX_HALF_DAY_MOTION = 8;
const MINUTE = 60_000;
// 逐步縮小：前後各找一格，直到 1 分鐘
const SEARCH_STEPS = [30 * MINUTE, 5 * MINUTE, MINUTE];
const DEGREE = Math.PI / 180;

/** 兩個向量的夾角（度）；角度很小時，用外積比用餘弦準 */
function getAngle(a: Vector3, b: Vector3): number {
  const cross = Math.hypot(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  return Math.atan2(cross, a.x * b.x + a.y * b.y + a.z * b.z) / DEGREE;
}

const getSeparation = (from: SkyDirection, to: SkyDirection) =>
  getAngle(toUnitVector(from.azimuth, from.altitude), toUnitVector(to.azimuth, to.altitude));

/** 由月亮指向另一個天體的方向，以朝天頂為上；接近頭頂時也正確 */
function getSide(moon: SkyDirection, other: SkyDirection): MoonSide {
  const sinMoon = Math.sin(moon.altitude * DEGREE);
  const cosMoon = Math.cos(moon.altitude * DEGREE);
  const altitude = other.altitude * DEGREE;
  const difference = (other.azimuth - moon.azimuth) * DEGREE;
  const right = Math.cos(altitude) * Math.sin(difference);
  const up = Math.sin(altitude) * cosMoon - Math.cos(altitude) * sinMoon * Math.cos(difference);
  return MOON_SIDES[(Math.round(Math.atan2(right, up) / DEGREE / 45) + 8) % 8];
}

interface Target {
  item:
    | Pick<Extract<MoonNeighbor, { kind: "planet" }>, "kind" | "id">
    | { kind: "star"; id: NeighborStar };
  // 半夜時的方向（J2000 赤道座標）
  vector: Vector3;
  getPosition: (time: number) => SkyDirection;
}

function getTargets(frame: SkyFrame): Target[] {
  const planets = PLANETS.map((id): Target => ({
    item: { kind: "planet", id },
    vector: frame.bodies[id][1],
    getPosition: (time) => getBodyPosition(frame, id, time),
  }));
  const stars = STARS.map(({ id, ra, dec }): Target => ({
    item: { kind: "star", id },
    vector: toUnitVector(ra, dec),
    getPosition: (time) => getStarPosition(frame, ra, dec, time),
  }));
  return [...planets, ...stars];
}

/** 某一天晚上（日落到隔天日出）月亮旁邊的行星與亮星，由近到遠；整晚看不到月亮時沒有 */
export function getMoonNeighbors(date: string, city: City): MoonNeighbor[] {
  const { start, end } = getNoonToNoon({ date, time: "12:00" }, city.timeZone);
  const frame = createSkyFrame(start, end, city);
  const midnightMoon = frame.bodies.moon[2];
  const targets = getTargets(frame).filter(
    ({ vector }) =>
      getAngle(midnightMoon, vector) < MAX_NEIGHBOR_SEPARATION + MAX_PARALLAX + MAX_HALF_DAY_MOTION,
  );
  if (targets.length === 0) return [];

  const isDark = (time: number) =>
    getBodyPosition(frame, "sun", time).altitude < DARK_SKY_SUN_ALTITUDE;
  /** 月亮的位置；天還沒黑或月亮太低時為 null */
  function getMoon(time: number): SkyDirection | null {
    if (!isDark(time)) return null;
    const moon = getBodyPosition(frame, "moon", time);
    return moon.altitude < MIN_MOON_ALTITUDE ? null : moon;
  }

  const [roughStep, ...fineSteps] = SEARCH_STEPS;
  const roughTimes: { time: number; moon: SkyDirection }[] = [];
  function addRoughTime(time: number) {
    const moon = getMoon(time);
    if (moon) roughTimes.push({ time, moon });
  }
  for (let time = start; time <= end; time += roughStep) {
    addRoughTime(time);
    const next = time + roughStep;
    if (isDark(time) === isDark(next)) continue;
    // 剛天黑就落下、快天亮才升起的，只看得到幾分鐘，要從天黑與天亮的那一分鐘找起
    let [low, high] = [time, next];
    while (high - low > MINUTE) {
      const middle = low + Math.floor((high - low) / 2 / MINUTE) * MINUTE;
      if (isDark(middle) === isDark(low)) low = middle;
      else high = middle;
    }
    addRoughTime(isDark(low) ? low : high);
  }

  /** 兩者都看得到的時間夠不夠久；標準和行星頁相同 */
  function isLongEnough(time: number, getPosition: Target["getPosition"]): boolean {
    let duration = 0;
    for (const step of [-MINUTE, MINUTE]) {
      let next = time + step;
      while (
        duration < MIN_PLANET_DURATION &&
        getMoon(next) &&
        getPosition(next).altitude >= MIN_PLANET_ALTITUDE
      ) {
        duration += MINUTE;
        next += step;
      }
    }
    return duration >= MIN_PLANET_DURATION;
  }

  /** 從地面看，月亮的視半徑（度） */
  function getMoonRadius(time: number): number {
    const { altitude } = getBodyPosition(frame, "moon", time);
    const distanceKm =
      Math.hypot(midnightMoon.x, midnightMoon.y, midnightMoon.z) * KM_PER_AU -
      EARTH_RADIUS_KM * Math.sin(altitude * DEGREE);
    return Math.asin(MOON_RADIUS_KM / distanceKm) / DEGREE;
  }

  const neighbors = targets.flatMap(({ item, getPosition }): MoonNeighbor[] => {
    let best: { time: number; separation: number; side: MoonSide } | null = null;
    function check(time: number, moon: SkyDirection | null) {
      const other = moon && getPosition(time);
      if (!moon || !other || other.altitude < MIN_PLANET_ALTITUDE) return;
      const separation = getSeparation(moon, other);
      if (!best || separation < best.separation) {
        best = { time, separation, side: getSide(moon, other) };
      }
    }

    for (const { time, moon } of roughTimes) check(time, moon);
    let range = roughStep;
    for (const step of fineSteps) {
      const center = (best as { time: number } | null)?.time;
      if (center === undefined) return [];
      for (let offset = step - range; offset < range; offset += step) {
        const time = center + offset;
        if (offset !== 0) check(time, getMoon(time));
      }
      range = step;
    }
    const { time, separation, side } = best!;
    if (separation > MAX_NEIGHBOR_SEPARATION || !isLongEnough(time, getPosition)) return [];
    return [
      {
        ...item,
        time: new Date(time),
        separation: Number(separation.toFixed(1)),
        side: separation < getMoonRadius(time) ? null : side,
      },
    ];
  });
  if (neighbors.length === 0 || getMoonNight(date, city).visibility.kind === "none") return [];
  return neighbors.sort((a, b) => a.separation - b.separation);
}

/** 各城市的每一次，依序是 PLANETS 的第幾個、1970 年起的分鐘數、角距、MOON_SIDES 的第幾個（被月亮遮住時是 -1） */
export type ApproachRecord = [number, number, number, number];

const records = approachData as unknown as Record<CityId, ApproachRecord[]>;

/** 時刻所在的那一晚（正午到隔天正午）開始的日期 */
export function getNightDate(time: number, { timeZone }: City): string {
  const moment = toLocalMoment(time, timeZone);
  return moment.time < "12:00" ? addDays(moment.date, -1) : moment.date;
}

/** 2026 到 2035 年，from 到 to 之間月亮靠近行星、而且在那個城市看得到的每一次，依時間排列 */
export function getMoonApproaches(
  from: Date,
  to: Date,
  city: City,
  maxSeparation = MAX_APPROACH_SEPARATION,
): MoonApproach[] {
  return records[city.id].flatMap(([planet, minute, separation, side]): MoonApproach[] => {
    const time = minute * MINUTE;
    if (time < from.getTime() || time > to.getTime() || separation > maxSeparation) return [];
    return [
      {
        planet: PLANETS[planet],
        date: getNightDate(time, city),
        time: new Date(time),
        separation,
        side: MOON_SIDES[side] ?? null,
      },
    ];
  });
}

/** 值得列進天象清單的：特別近，而且不是水星。水星很低，常常只看得到幾分鐘 */
export function getNotableApproaches(from: Date, to: Date, city: City): MoonApproach[] {
  return getMoonApproaches(from, to, city, MAX_EVENT_SEPARATION).filter(
    ({ planet }) => planet !== "mercury",
  );
}
