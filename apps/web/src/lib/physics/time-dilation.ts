// 時間膨脹：狹義相對論（等速飛行）與史瓦西度規（不自轉黑洞外的靜止觀察者）

export const BETA_RANGE = { min: 0, max: 0.999999, default: 0.9 };
// 半徑單位：史瓦西半徑
export const RADIUS_RANGE = { min: 1.0001, max: 100, default: 1.5 };

// 距離（光年）取常用值：
// 比鄰星：Gaia 視差量得 4.2465 光年，https://en.wikipedia.org/wiki/Proxima_Centauri
// TRAPPIST-1：NASA 系外行星資料庫為 12.43 秒差距，與系外行星頁一致，https://exoplanetarchive.ipac.caltech.edu/overview/TRAPPIST-1
// 銀河系中心：GRAVITY 合作團隊量得 8178 秒差距，https://arxiv.org/abs/1904.05721
// 仙女座星系：NASA 標示約 250 萬光年，https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/
export const DESTINATIONS = [
  { id: "proxima-centauri", lightYears: 4.2465 },
  { id: "trappist-1", lightYears: 40.5 },
  { id: "galactic-center", lightYears: 26700 },
  { id: "andromeda", lightYears: 2500000 },
] as const;

export type DestinationId = (typeof DESTINATIONS)[number]["id"];

export function getLorentzFactor(beta: number): number {
  // 分解成 (1 − β)(1 + β)，避免 β 接近 1 時 1 − β² 失去精度
  return 1 / Math.sqrt((1 - beta) * (1 + beta));
}

// 單程；beta 為 0 時永遠到不了，兩個時間都是 Infinity
export function getTrip(
  lightYears: number,
  beta: number,
): { earthYears: number; travelerYears: number } {
  if (beta === 0) {
    return { earthYears: Infinity, travelerYears: Infinity };
  }
  const earthYears = lightYears / beta;
  return { earthYears, travelerYears: earthYears / getLorentzFactor(beta) };
}

// 1g（9.80665 m/s²）換成光年與年的單位；兩者相乘後，光速為 1
const ONE_G = 1.0323;

/**
 * 前半段以 1g 加速、後半段以 1g 減速並停在目的地的單程時間，相對論火箭的公式：
 * https://math.ucr.edu/home/baez/physics/Relativity/SR/Rocket/rocket.html
 */
export function getAcceleratedTrip(lightYears: number): {
  earthYears: number;
  travelerYears: number;
} {
  return {
    earthYears: 2 * Math.sqrt((lightYears / 2) ** 2 + lightYears / ONE_G),
    travelerYears: (2 / ONE_G) * Math.acosh((ONE_G * lightYears) / 2 + 1),
  };
}

// 遠處經過時間 ÷ 當地經過時間 = 1/√(1 − 1/r)
export function getGravityFactor(radius: number): number {
  return Math.sqrt(radius / (radius - 1));
}

function parseNumber(value: string | null, range: typeof BETA_RANGE): number {
  // 空字串會被 Number() 轉成 0，須視為未提供
  if (!value?.trim()) {
    return range.default;
  }
  const number = Number(value);
  if (number >= range.min && number <= range.max) {
    return number;
  }
  return range.default;
}

export interface DilationParams {
  mode: "speed" | "gravity";
  beta: number;
  trip: DestinationId;
  radius: number;
}

export function parseDilationParams(params: URLSearchParams): DilationParams {
  const destination = DESTINATIONS.find(({ id }) => id === params.get("trip"));
  return {
    mode: params.get("mode") === "gravity" ? "gravity" : "speed",
    // 只取到小數 8 位，與畫面顯示的精度一致；慢到幾乎不動時視為停在原地
    beta: Number(parseNumber(params.get("beta"), BETA_RANGE).toFixed(8)),
    trip: destination?.id ?? DESTINATIONS[0].id,
    radius: parseNumber(params.get("radius"), RADIUS_RANGE),
  };
}
