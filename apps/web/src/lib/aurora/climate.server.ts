import climate from "./climate.json";
import type { AuroraPlaceId } from "./places";

// 夜裡至少天黑這麼久的月份，才拿來比較雲量（小時）
const MIN_DARK_HOURS = 4;
// 和最少的月份差不到這麼多（百分點），視為一樣少
const SIMILAR_CLOUDS = 3;
// 一樣少的月份超過這麼多時，等於每個月都差不多
const MAX_CLEAREST_MONTHS = 4;

export interface PlaceClimate {
  // 1 到 12 月夜間的平均雲量（%），極晝的月份沒有數字
  clouds: (number | null)[];
  // 每個月中旬，夜裡天黑幾小時
  darkHours: number[];
  // 一晚至少天黑 2 小時的期間（MM-DD，起訖可能跨年）；整年都有時為 null
  season: { start: string; end: string } | null;
  // 雲最少的月份（1 到 12）與它們的平均；每個月都差不多時，是天黑的月份的平均
  clearest: { months: number[]; cloud: number; isUniform: boolean };
}

/** 每個月有多少比例的日子達到磁暴（%），以及統計的年份 */
export const STORM_DAYS: { years: number[]; percent: number[] } = climate.storms;

function getClearest(clouds: (number | null)[], darkHours: number[]): PlaceClimate["clearest"] {
  const candidates = clouds
    .map((cloud, index) => ({ month: index + 1, cloud }))
    .filter(
      (item): item is { month: number; cloud: number } =>
        item.cloud !== null && darkHours[item.month - 1] >= MIN_DARK_HOURS,
    );
  const lowest = Math.min(...candidates.map(({ cloud }) => cloud));
  const similar = candidates.filter(({ cloud }) => cloud <= lowest + SIMILAR_CLOUDS);
  const isUniform = similar.length > MAX_CLEAREST_MONTHS;
  const chosen = isUniform ? candidates : similar;
  return {
    months: chosen.map(({ month }) => month),
    cloud: Math.round(chosen.reduce((sum, { cloud }) => sum + cloud, 0) / chosen.length),
    isUniform,
  };
}

export function getPlaceClimate(id: AuroraPlaceId): PlaceClimate {
  const { clouds, darkHours, season } = climate.places[id];
  return { clouds, darkHours, season, clearest: getClearest(clouds, darkHours) };
}
