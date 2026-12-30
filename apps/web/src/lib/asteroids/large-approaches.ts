/**
 * 2027 到 2036 年，絕對星等 22 以下（大約寬 140 公尺以上）、最近時在 2.6 倍月球距離以內的已知小行星。
 * 取自 JPL 的掠過資料 API（2026-12-30 查詢），由 TDB 換成世界時；大小是 JPL 的測量值，沒有測量的由亮度推估
 */
export const LARGE_APPROACHES = [
  {
    designation: "1999 AN10",
    time: "2027-08-07T07:10:00Z",
    distanceKm: 389_855,
    diameterMeters: { min: 652, max: 1459 },
  },
  {
    designation: "2001 WN5",
    time: "2028-06-26T05:22:00Z",
    distanceKm: 248_700,
    diameterMeters: { min: 932, max: 932 },
  },
  {
    designation: "2024 QP2",
    time: "2028-10-15T17:31:00Z",
    distanceKm: 220_500,
    diameterMeters: { min: 130, max: 300 },
  },
  {
    designation: "1997 XF11",
    time: "2028-10-26T06:43:00Z",
    distanceKm: 929_200,
    diameterMeters: { min: 704, max: 704 },
  },
  {
    designation: "99942",
    time: "2029-04-13T21:45:00Z",
    distanceKm: 38_010,
    diameterMeters: { min: 340, max: 340 },
  },
  {
    designation: "2023 QP8",
    time: "2034-11-21T14:40:00Z",
    distanceKm: 651_000,
    diameterMeters: { min: 130, max: 290 },
  },
] as const;

export type LargeApproach = (typeof LARGE_APPROACHES)[number];

/** 還沒過去的大型掠過 */
export function getLargeApproaches(now: Date): LargeApproach[] {
  return LARGE_APPROACHES.filter(({ time }) => Date.parse(time) > now.getTime());
}
