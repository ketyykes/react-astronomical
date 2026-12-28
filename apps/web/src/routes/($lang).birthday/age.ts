/** 足歲；兩個參數都是 YYYY-MM-DD。2 月 29 日出生的人，平年在 3 月 1 日滿歲 */
export function getAge(birthday: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthday.slice(0, 4));
  // 月日的格式固定，可以直接比較先後
  return today.slice(5) < birthday.slice(5) ? years - 1 : years;
}
