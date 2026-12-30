/**
 * 2027 到 2036 年，絕對星等 22 以下（大約寬 140 公尺以上）、最近時在 2.6 倍月球距離以內的已知小行星。
 * 取自 JPL 的掠過資料 API（2026-12-30 查詢，見 LARGE_APPROACHES_CHECKED_ON），distanceKm 是 3 個標準差的範圍，
 * 由 TDB 換成世界時；大小是 JPL 的測量值，沒有測量的由亮度推估
 */
export const LARGE_APPROACHES = [
  {
    designation: "1999 AN10",
    time: "2027-08-07T07:10:00Z",
    timeUncertaintyMinutes: 1,
    distanceKm: { nominal: 389_855, min: 389_739, max: 389_971 },
    diameterMeters: { min: 652, max: 1459 },
  },
  {
    designation: "2001 WN5",
    time: "2028-06-26T05:22:00Z",
    timeUncertaintyMinutes: 1,
    distanceKm: { nominal: 248_711, min: 248_688, max: 248_734 },
    diameterMeters: { min: 932, max: 932 },
  },
  {
    designation: "2024 QP2",
    time: "2028-10-15T17:31:00Z",
    timeUncertaintyMinutes: 787,
    distanceKm: { nominal: 220_532, min: 217_463, max: 352_726 },
    diameterMeters: { min: 130, max: 300 },
  },
  {
    designation: "1997 XF11",
    time: "2028-10-26T06:43:00Z",
    timeUncertaintyMinutes: 1,
    distanceKm: { nominal: 929_228, min: 929_207, max: 929_248 },
    diameterMeters: { min: 704, max: 704 },
  },
  {
    designation: "99942",
    time: "2029-04-13T21:45:00Z",
    timeUncertaintyMinutes: 1,
    distanceKm: { nominal: 38_011, min: 38_008, max: 38_015 },
    diameterMeters: { min: 340, max: 340 },
  },
  {
    designation: "2023 QP8",
    time: "2034-11-21T14:40:00Z",
    timeUncertaintyMinutes: 912,
    distanceKm: { nominal: 651_026, min: 485_894, max: 846_984 },
    diameterMeters: { min: 130, max: 290 },
  },
] as const;

/** 向 JPL 查詢的日期 */
export const LARGE_APPROACHES_CHECKED_ON = "2026-12-30";

export type LargeApproach = (typeof LARGE_APPROACHES)[number];

// 最接近的時刻之後，當天晚上仍是最好的觀賞時機
const VIEWING_MS = 18 * 3_600_000;

/** 還沒過去的大型掠過，包含當晚還看得到的 */
export function getLargeApproaches(now: Date): LargeApproach[] {
  return LARGE_APPROACHES.filter(({ time }) => Date.parse(time) + VIEWING_MS > now.getTime());
}
