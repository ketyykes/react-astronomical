export const MARS_GRAVITY_RATIO = 0.379;
export const MARS_YEAR_DAYS = 686.98;

const DAY_MS = 86_400_000;

// TAI − UTC 閏秒（起始日由新到舊）；2000 年以前一律以 32 秒計，歷史日期會有數十秒內的誤差
const LEAP_SECONDS = [
  [Date.UTC(2017, 0, 1), 37],
  [Date.UTC(2015, 6, 1), 36],
  [Date.UTC(2012, 6, 1), 35],
  [Date.UTC(2009, 0, 1), 34],
  [Date.UTC(2006, 0, 1), 33],
] as const;

export function getMarsWeight(earthKg: number): number {
  return earthKg * MARS_GRAVITY_RATIO;
}

export function getMarsJump(earthCm: number): number {
  return earthCm / MARS_GRAVITY_RATIO;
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
  const leapSeconds = LEAP_SECONDS.find(([start]) => date.getTime() >= start)?.[1] ?? 32;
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
