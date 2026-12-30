/** 滿月表可以看的年份，和日月食資料的範圍相同，才能標出哪一次有月食 */
export const FIRST_MOON_YEAR = 2026;
export const LAST_MOON_YEAR = 2050;

export function parseMoonYear(value: string | undefined): number | null {
  if (!value || !/^\d{4}$/.test(value)) return null;
  const year = Number(value);
  return year >= FIRST_MOON_YEAR && year <= LAST_MOON_YEAR ? year : null;
}
