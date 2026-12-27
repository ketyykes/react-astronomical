// 重新產生 2026–2035 年的行星大事資料 src/lib/astronomy/planet-events-data.json
// 在儲存庫任一位置執行：node apps/web/scripts/generate-planet-events.ts，再以 vp check --fix 整理資料檔的格式
import { writeFileSync } from "node:fs";

import {
  AngleBetween,
  AngleFromSun,
  Body,
  GeoVector,
  SearchMaxElongation,
  SearchRelativeLongitude,
} from "astronomy-engine";

import type {
  ConjunctionRecord,
  ElongationRecord,
  OppositionRecord,
  PlanetEventRecord,
} from "../src/lib/astronomy/planet-events.server";

const DAY = 86_400_000;
const START = new Date("2026-01-01T00:00:00Z");
const END = new Date("2036-01-01T00:00:00Z");
// 相合的地心角距上限（度）
const MAX_SEPARATION = 5;
const SEARCH_TOLERANCE = 1000;

const INNER_PLANETS = [
  { id: "mercury", body: Body.Mercury },
  { id: "venus", body: Body.Venus },
] as const;
const NAKED_EYE_OUTER_PLANETS = [
  { id: "mars", body: Body.Mars },
  { id: "jupiter", body: Body.Jupiter },
  { id: "saturn", body: Body.Saturn },
] as const;
const NAKED_EYE_PLANETS = [...INNER_PLANETS, ...NAKED_EYE_OUTER_PLANETS];
const OUTER_PLANETS = [
  ...NAKED_EYE_OUTER_PLANETS,
  { id: "uranus", body: Body.Uranus },
  { id: "neptune", body: Body.Neptune },
] as const;

type Planet = (typeof NAKED_EYE_PLANETS)[number];

function formatTime(time: number) {
  return `${new Date(time).toISOString().slice(0, 19)}Z`;
}

function round(value: number) {
  return Math.round(value * 100) / 100;
}

// 衝的定義與火星頁相同：地球與行星的日心黃經相同。與國立天文台採用的地心視黃經相差不到半小時
function getOppositions(): OppositionRecord[] {
  return OUTER_PLANETS.flatMap(({ id, body }) => {
    const records: OppositionRecord[] = [];
    let time = SearchRelativeLongitude(body, 0, START).date;
    while (time < END) {
      records.push({ type: "opposition", planet: id, time: formatTime(time.getTime()) });
      time = SearchRelativeLongitude(body, 0, new Date(time.getTime() + 100 * DAY)).date;
    }
    return records;
  });
}

function getElongations(): ElongationRecord[] {
  return INNER_PLANETS.flatMap(({ id, body }) => {
    const records: ElongationRecord[] = [];
    let event = SearchMaxElongation(body, START);
    while (event.time.date < END) {
      records.push({
        type: "elongation",
        planet: id,
        time: formatTime(event.time.date.getTime()),
        direction: event.visibility === "evening" ? "east" : "west",
        separation: round(event.elongation),
      });
      // 從同一時刻再找會得到同一次；水星相鄰兩次大距至少相隔一個月
      event = SearchMaxElongation(body, new Date(event.time.date.getTime() + 20 * DAY));
    }
    return records;
  });
}

function getSeparation(first: Planet, second: Planet, time: number) {
  const date = new Date(time);
  return AngleBetween(GeoVector(first.body, date, true), GeoVector(second.body, date, true));
}

// 逐日取樣找出角距的谷底，再以三分搜尋求出最接近的時刻
function getPairConjunctions(first: Planet, second: Planet): ConjunctionRecord[] {
  const records: ConjunctionRecord[] = [];
  let previous = Infinity;
  let current = getSeparation(first, second, START.getTime() - DAY);

  for (let day = START.getTime() - DAY; day <= END.getTime(); day += DAY) {
    const next = getSeparation(first, second, day + DAY);
    if (current <= previous && current < next) {
      let low = day - DAY;
      let high = day + DAY;
      while (high - low > SEARCH_TOLERANCE) {
        const third = (high - low) / 3;
        if (
          getSeparation(first, second, low + third) < getSeparation(first, second, high - third)
        ) {
          high -= third;
        } else {
          low += third;
        }
      }
      const time = (low + high) / 2;
      const separation = getSeparation(first, second, time);
      if (separation < MAX_SEPARATION && time >= START.getTime() && time < END.getTime()) {
        const date = new Date(time);
        records.push({
          type: "conjunction",
          planets: [first.id, second.id],
          time: formatTime(time),
          separation: round(separation),
          sunSeparation: round(
            Math.min(AngleFromSun(first.body, date), AngleFromSun(second.body, date)),
          ),
        });
      }
    }
    previous = current;
    current = next;
  }
  return records;
}

const conjunctions = NAKED_EYE_PLANETS.flatMap((first, i) =>
  NAKED_EYE_PLANETS.slice(i + 1).flatMap((second) => getPairConjunctions(first, second)),
);
const events: PlanetEventRecord[] = [
  ...getOppositions(),
  ...getElongations(),
  ...conjunctions,
].sort((a, b) => a.time.localeCompare(b.time));
writeFileSync(
  new URL("../src/lib/astronomy/planet-events-data.json", import.meta.url),
  `${JSON.stringify(events, null, 2)}\n`,
);
console.log(`已寫入 ${events.length} 項行星大事`);
