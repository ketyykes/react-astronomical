import {
  getNearbyStargazing,
  type StargazingNight,
  type StargazingRating,
} from "@/lib/astronomy/stargazing.server";
import { resolveCity } from "@/lib/cities";
import {
  STARGAZING_SPOTS,
  type StargazingSpot,
  type StargazingSpotId,
} from "@/lib/stargazing-spots/spots";
import { getForecast, type WeatherForecast } from "@/lib/weather.server";

/** 一個地點某一晚的判斷，各欄位的意思和觀星天氣相同 */
export type SpotNight = Pick<
  StargazingNight,
  "date" | "rating" | "window" | "minCloud" | "windowMoon" | "isMoonlit" | "moonIllumination"
>;

export interface SpotForecast {
  spot: StargazingSpot;
  nights: SpotNight[];
}

/** 最值得去的地點與哪一晚 */
export interface SpotPick {
  id: StargazingSpotId;
  night: SpotNight;
}

export interface SpotNights {
  // 要比較的幾晚；今晚天黑的時段已經過了時，從下一晚開始
  dates: string[];
  // dates 的第一晚是不是今晚
  startsTonight: boolean;
  // 來源最早一筆更新預報的時刻；完全沒有預報時為 null
  updatedAt: Date | null;
  // 第一晚最適合的在前
  spots: SpotForecast[];
  // 第一晚最值得去的地點；都不適合或沒有預報時為 null
  best: SpotPick | null;
  // 第一晚都不適合時，之後最有機會的一晚
  later: SpotPick | null;
}

// 天色以台灣中部的城市計算
const SKY_CITY = resolveCity("taichung");
const RATING_ORDER: Record<StargazingRating, number> = { good: 0, mixed: 1, poor: 2, unknown: 3 };

/** 等級高的優先，其次雲少的，再其次時段長的 */
function compareNights(a: SpotNight, b: SpotNight): number {
  const getLength = ({ window }: SpotNight) =>
    window ? window.end.getTime() - window.start.getTime() : 0;
  return (
    RATING_ORDER[a.rating] - RATING_ORDER[b.rating] ||
    Math.round(a.window?.cloud ?? 100) - Math.round(b.window?.cloud ?? 100) ||
    getLength(b) - getLength(a)
  );
}

/** 晚上可以直接進入的地點裡，某一晚最值得去的；都不適合時為 null */
function pickBest(spots: SpotForecast[], index: number): SpotPick | null {
  const [best] = spots
    .filter(({ spot, nights }) => spot.access === "open" && nights[index]?.window)
    .sort((a, b) => compareNights(a.nights[index], b.nights[index]));
  return best ? { id: best.spot.id, night: best.nights[index] } : null;
}

const toSpotNight = ({
  date,
  rating,
  window,
  minCloud,
  windowMoon,
  isMoonlit,
  moonIllumination,
}: StargazingNight): SpotNight => ({
  date,
  rating,
  window,
  minCloud,
  windowMoon,
  isMoonlit,
  moonIllumination,
});

/** forecasts 的順序和 STARGAZING_SPOTS 相同；沒有預報的地點仍然列出 */
export function getSpotNights(now: Date, forecasts: (WeatherForecast | null)[]): SpotNights {
  const allNights = getNearbyStargazing(now, SKY_CITY, forecasts);
  const startsTonight = !allNights[0][0].isOver;
  const spots = STARGAZING_SPOTS.map((spot, index) => ({
    spot,
    nights: allNights[index].slice(startsTonight ? 0 : 1).map(toSpotNight),
  }));

  // 今晚最適合的在前；相同的維持由北到南
  spots.sort((a, b) => compareNights(a.nights[0], b.nights[0]));

  const best = pickBest(spots, 0);
  const [later] = best
    ? []
    : [1, 2]
        .flatMap((index) => pickBest(spots, index) ?? [])
        .sort((a, b) => compareNights(a.night, b.night));
  const updates = forecasts.flatMap((forecast) => forecast?.updatedAt.getTime() ?? []);
  return {
    dates: spots[0].nights.map(({ date }) => date),
    startsTonight,
    updatedAt: updates.length > 0 ? new Date(Math.min(...updates)) : null,
    spots,
    best,
    later: later ?? null,
  };
}

/** 取得每個地點的預報並判斷；頁面與 API 共用。個別地點失敗時不影響其他地點 */
export async function loadSpotNights(now: Date): Promise<SpotNights> {
  return getSpotNights(
    now,
    await Promise.all(STARGAZING_SPOTS.map((spot) => getForecast(spot, now))),
  );
}
