import { Body, Ecliptic, GeoVector, SearchMoonPhase } from "astronomy-engine";

const RATE_SPAN = 600_000;

/** 角度換算到 -180 至 180 度 */
const normalize = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;

/** 從地球看，月球的黃經比太陽多幾度 */
function getElongation(time: number): number {
  const [moon, sun] = [Body.Moon, Body.Sun].map(
    (body) => Ecliptic(GeoVector(body, new Date(time), true)).elon,
  );
  return moon - sun;
}

/**
 * after 之後第一次月相角為 angle 的時刻（毫秒），0 是朔、180 是望；after 不可太接近那個時刻。
 * SearchMoonPhase 沒有算進太陽的光行差（約 20.5 角秒），會晚大約 40 秒，因此再修正到視黃經；
 * 修正後和臺北天文館 2027 年鑑的 49 個時刻都在同一分鐘
 */
export function searchMoonPhase(angle: number, after: Date): number {
  let time = SearchMoonPhase(angle, after, 40)!.date.getTime();
  for (let count = 0; count < 3; count += 1) {
    const change = normalize(getElongation(time + RATE_SPAN) - getElongation(time - RATE_SPAN));
    time -= normalize(getElongation(time) - angle) / (change / (2 * RATE_SPAN));
  }
  return time;
}
