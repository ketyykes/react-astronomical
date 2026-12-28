const DAY = 86_400_000;

/** 可以選的日期範圍；公開 API 的 date 參數也用相同的範圍 */
export const FIRST_DATE = "1900-01-01";
export const LAST_DATE = "2100-12-31";

/** 世界時日期（YYYY-MM-DD）與 1970 年起算的天數互換，天數才方便加減與播放 */
export function toDay(date: string): number {
  return Date.parse(date) / DAY;
}

export function toDate(day: number): string {
  return new Date(day * DAY).toISOString().slice(0, 10);
}

/** 位置以當天的世界時正午計算；day 可以有小數 */
export function getNoon(day: number): Date {
  return new Date((day + 0.5) * DAY);
}

export function isSelectable(date: string): boolean {
  // Date.parse 可能把 2 月 30 日算成 3 月，換算回來不同就是不存在的日期
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    date >= FIRST_DATE &&
    date <= LAST_DATE &&
    !Number.isNaN(toDay(date)) &&
    toDate(toDay(date)) === date
  );
}
