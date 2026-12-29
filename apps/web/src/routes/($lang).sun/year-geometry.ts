import type { YearDay } from "@/lib/astronomy/sun-times";

export const CHART_MINUTES = 1440;

// 曲線很平滑，隔幾天取一點就夠；檔案小很多
const SAMPLE_DAYS = 4;
// 相鄰兩天差這麼多分鐘，就是日光節約時間開始或結束
const CLOCK_JUMP = 30;

/** 畫圖要用的日子：每隔幾天一筆，加上頭尾與時鐘調整的前後兩天，才不會把跳一小時畫成斜線 */
export function getSampleIndexes(days: YearDay[]): number[] {
  const isJump = (index: number) =>
    index > 0 && Math.abs(days[index].sunrise - days[index - 1].sunrise) > CLOCK_JUMP;
  return days.flatMap((_, index) => {
    const isSample = index % SAMPLE_DAYS === 0 || index === days.length - 1;
    const isEdge = isJump(index) || (index + 1 < days.length && isJump(index + 1));
    return isSample || isEdge ? [index] : [];
  });
}

/** 兩條曲線之間的範圍；橫軸是第幾天，縱軸是一天裡的分鐘 */
export function getArea(
  days: YearDay[],
  getTop: (day: YearDay) => number,
  getBottom: (day: YearDay) => number,
): string {
  const indexes = getSampleIndexes(days);
  function toPoint(index: number, minute: number): string {
    // 每天畫在正中間；頭尾延伸半天，才會貼齊圖的邊緣
    let x = index + 0.5;
    if (index === 0) x = 0;
    if (index === days.length - 1) x = days.length;
    return `${x} ${Math.round(minute)}`;
  }
  const top = indexes.map((index) => toPoint(index, getTop(days[index])));
  const bottom = indexes.map((index) => toPoint(index, getBottom(days[index]))).reverse();
  return `M${[...top, ...bottom].join("L")}Z`;
}
