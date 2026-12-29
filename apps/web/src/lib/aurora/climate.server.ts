import climate from "./climate.json";
import type { AuroraPlaceId } from "./places";

// 一晚最多算這麼久（小時）；冬天的夜再長，也不會從傍晚看到早上
const WATCHING_HOURS = 8;
// 和最好的月份差不到兩成，視為一樣好
const SIMILAR_RATIO = 0.8;

export interface PlaceClimate {
  // 1 到 12 月夜間的平均雲量（%），極晝的月份沒有數字
  clouds: (number | null)[];
  // 每個月中旬，夜裡天黑幾小時（小數一位）
  darkHours: number[];
  // 夜最長的月份
  longestMonth: number;
  // 一晚至少天黑 2 小時的期間（MM-DD，起訖可能跨年）；整年都有時為 null
  season: { start: string; end: string } | null;
  // 天黑又沒有雲的時間最長的月份（1 到 12），以及這些月份平均一晚有幾小時、雲量多少（%）
  best: { months: number[]; hours: number; cloud: number };
}

/** 每個月有多少比例的日子達到磁暴（%），以及統計的年份 */
export const STORM_DAYS: { years: number[]; percent: number[] } = climate.storms;

function getBest(clouds: (number | null)[], darkHours: number[]): PlaceClimate["best"] {
  // 極晝的月份沒有雲量，也不會天黑
  const clearHours = clouds.map(
    (cloud, index) => Math.min(darkHours[index], WATCHING_HOURS) * (1 - (cloud ?? 100) / 100),
  );
  const highest = Math.max(...clearHours);
  const months = clearHours.flatMap((hours, index) =>
    hours >= highest * SIMILAR_RATIO ? index + 1 : [],
  );
  const getAverage = (values: (number | null)[]) =>
    Math.round(months.reduce((sum, month) => sum + values[month - 1]!, 0) / months.length);
  return { months, hours: getAverage(clearHours), cloud: getAverage(clouds) };
}

export function getPlaceClimate(id: AuroraPlaceId): PlaceClimate {
  const { clouds, darkHours, season } = climate.places[id];
  return {
    clouds,
    darkHours,
    longestMonth: darkHours.indexOf(Math.max(...darkHours)) + 1,
    season,
    best: getBest(clouds, darkHours),
  };
}
