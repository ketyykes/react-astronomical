export const MARS_GRAVITY_RATIO = 0.379;
export const MARS_YEAR_DAYS = 686.98;

const DAY_MS = 86_400_000;
export const EARLIEST_BIRTHDAY = "1900-01-01";

export function getMarsWeight(earthKg: number): number {
  return earthKg * MARS_GRAVITY_RATIO;
}

export function getMarsJump(earthCm: number): number {
  return earthCm / MARS_GRAVITY_RATIO;
}

/** 兩個參數都是 YYYY-MM-DD；先確認格式，五位數的年份才不會通過字串比較 */
export function isValidBirthday(birthday: string, today: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(birthday) && birthday >= EARLIEST_BIRTHDAY && birthday <= today;
}

export function getMarsAge(birthDate: Date, now: Date): { years: number; nextBirthday: Date } {
  const marsYearMs = MARS_YEAR_DAYS * DAY_MS;
  const years = (now.getTime() - birthDate.getTime()) / marsYearMs;
  const nextBirthday = new Date(birthDate.getTime() + (Math.floor(years) + 1) * marsYearMs);

  return { years, nextBirthday };
}

// 協調火星時（MTC），公式取自 Allison 與 McEwen（NASA GISS Mars24）
// 回傳的是火星時分秒，1 火星秒約等於 1.0275 地球秒
export function getCoordinatedMarsTime(date: Date): {
  hours: number;
  minutes: number;
  seconds: number;
} {
  // TAI − UTC 閏秒：2017 年起為 37 秒，更早一律用 32 秒；
  // 2000 至 2016 年最多差 4 秒，1999 年以前可能差到數十秒
  const leapSeconds = date.getTime() >= Date.UTC(2017, 0, 1) ? 37 : 32;
  const julianDateTt = date.getTime() / DAY_MS + 2_440_587.5 + (leapSeconds + 32.184) / 86_400;
  const marsSolDate = (julianDateTt - 2_405_522.0028779) / 1.0274912517;
  const solFraction = marsSolDate - Math.floor(marsSolDate);
  const totalSeconds = Math.floor(solFraction * 86_400);

  return {
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor(totalSeconds / 60) % 60,
    seconds: totalSeconds % 60,
  };
}
