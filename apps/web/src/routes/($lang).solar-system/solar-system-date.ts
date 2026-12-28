const DAY = 86_400_000;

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
