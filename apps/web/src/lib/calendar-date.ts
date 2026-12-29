const DAY = 86_400_000;

/** 網頁與公開 API 可以選的日期範圍 */
export const FIRST_DATE = "1900-01-01";
export const LAST_DATE = "2100-12-31";

/** 是不是範圍內真的存在的日期（YYYY-MM-DD） */
export function isSelectableDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < FIRST_DATE || date > LAST_DATE) {
    return false;
  }
  // 2 月 30 日可能被算成 3 月，換算回來不同就是不存在的日期
  const time = Date.parse(date);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === date;
}

/** YYYY-MM-DD 加減天數 */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}
