export const LUNAR_DISTANCE_KM = 384_400;
export const EARTH_RADIUS_KM = 6378;

export interface Range {
  min: number;
  max: number;
}

export interface AsteroidApproach {
  // 編號或暫定編號，例如 893859、2026 YP2
  designation: string;
  // 有名字的用名字，其他用暫定編號
  name: string;
  // 世界時，四捨五入到分鐘
  time: Date;
  // 時刻與距離的範圍都是 3 個標準差
  timeUncertaintyMinutes: number;
  // 與地球中心的距離
  distanceKm: Range & { nominal: number };
  speedKmPerSecond: number;
  // 由亮度推估，不是測量值；沒有亮度時為 null
  diameterMeters: Range | null;
}

// 反照率愈高，同樣的亮度代表愈小；0.25 到 0.05 與 JPL 列表使用的範圍相同
const ALBEDOS = { min: 0.25, max: 0.05 };

/**
 * 由絕對星等推估直徑（公尺），公式與對照表見 https://cneos.jpl.nasa.gov/tools/ast_size_est.html
 */
export function estimateDiameter(absoluteMagnitude: number): Range {
  const getDiameter = (albedo: number) =>
    ((1329 * 1000) / Math.sqrt(albedo)) * 10 ** (-absoluteMagnitude / 5);
  return { min: getDiameter(ALBEDOS.min), max: getDiameter(ALBEDOS.max) };
}

/** 顯示用的直徑：兩位有效數字，不到 10 公尺時取整數 */
export function roundDiameter(meters: number): number {
  return meters < 10 ? Math.max(Math.round(meters), 1) : Number(meters.toPrecision(2));
}

// 用來比喻大小的東西與長度上限（公尺）；上限取相鄰兩者長度的幾何平均。
// 長度：汽車約 4.5、公車約 12、波音 737 約 40、足球場約 105、台北 101 高 508
const SIZE_CLASSES = [
  { id: "car", below: 7 },
  { id: "bus", below: 22 },
  { id: "airliner", below: 65 },
  { id: "footballField", below: 230 },
  { id: "skyscraper", below: 750 },
] as const;

export type SizeClass = (typeof SIZE_CLASSES)[number]["id"] | "mountain";

/** 依推估範圍的幾何平均分級，圖上點的大小也依此決定 */
export function getSizeClass({ min, max }: Range): SizeClass {
  const middle = Math.sqrt(min * max);
  return SIZE_CLASSES.find(({ below }) => middle < below)?.id ?? "mountain";
}

/** exact 寫到分鐘；approximate 寫到分鐘但標「約」；day 只寫日期 */
export type TimePrecision = "exact" | "approximate" | "day";

export function getTimePrecision({
  timeUncertaintyMinutes,
}: Pick<AsteroidApproach, "timeUncertaintyMinutes">): TimePrecision {
  if (timeUncertaintyMinutes > 3 * 60) return "day";
  return timeUncertaintyMinutes > 10 ? "approximate" : "exact";
}

/** 誤差超過 5% 時，只寫一個距離會讓人以為很確定 */
export function hasWideRange({ nominal, min, max }: AsteroidApproach["distanceKm"]): boolean {
  return (max - min) / 2 > nominal * 0.05;
}

/** 誤差放寬到 5 個標準差仍在地球之外；來源的 min 只有 3 個，不足以說不會撞上 */
export function isClearOfEarth({ distanceKm }: Pick<AsteroidApproach, "distanceKm">): boolean {
  const { nominal, min } = distanceKm;
  return nominal - ((nominal - min) * 5) / 3 > EARTH_RADIUS_KM;
}
