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

/** 雲最少的地點與哪一晚 */
export interface SpotPick {
  id: StargazingSpotId;
  night: SpotNight;
}

export interface SpotNights {
  // 要比較的幾晚；今晚只剩不到 2 小時天黑時來不及出發，從下一晚開始
  dates: string[];
  // dates 的第一晚是不是今晚
  startsTonight: boolean;
  // 來源最早一筆更新預報的時刻；完全沒有預報時為 null
  updatedAt: Date | null;
  // 第一晚雲最少的在前
  spots: SpotForecast[];
  // 第一晚雲最少的地點；雲都太多或沒有預報時為 null
  clearest: SpotPick | null;
  // 第一晚的雲都太多時，之後雲最少的一晚
  later: SpotPick | null;
}

// 天黑的時段至少要剩這麼久，才來得及今晚出發
const MIN_REMAINING = 2 * 3_600_000;

// 天色以台灣中部的城市計算
const SKY_CITY = resolveCity("taichung");
const RATING_ORDER: Record<StargazingRating, number> = { good: 0, mixed: 1, poor: 2, unknown: 3 };

// 雲量預報沒有準到幾個百分點，相差不到約 10 個百分點視為相同
const getCloudLevel = ({ window }: SpotNight) => Math.round((window?.cloud ?? 100) / 10);

/** 某一晚等級高的優先，其次雲少的；雲量差不多時，海拔高的優先 */
function compareSpots(a: SpotForecast, b: SpotForecast, index: number): number {
  const [nightA, nightB] = [a.nights[index], b.nights[index]];
  return (
    RATING_ORDER[nightA.rating] - RATING_ORDER[nightB.rating] ||
    getCloudLevel(nightA) - getCloudLevel(nightB) ||
    (b.spot.elevation ?? 0) - (a.spot.elevation ?? 0)
  );
}

/** 某一晚雲最少的地點；雲都太多時為 null */
function pickClearest(spots: SpotForecast[], index: number): SpotPick | null {
  const [clearest] = spots
    .filter(({ nights }) => nights[index]?.window)
    .sort((a, b) => compareSpots(a, b, index));
  return clearest ? { id: clearest.spot.id, night: clearest.nights[index] } : null;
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
  const [tonight] = allNights[0];
  const startsTonight = tonight.dark.end.getTime() - now.getTime() >= MIN_REMAINING;
  const spots = STARGAZING_SPOTS.map((spot, index) => ({
    spot,
    nights: allNights[index].slice(startsTonight ? 0 : 1).map(toSpotNight),
  }));

  // 第一晚雲最少的在前；相同的維持由北到南
  spots.sort((a, b) => compareSpots(a, b, 0));

  const clearest = pickClearest(spots, 0);
  const [later] = clearest
    ? []
    : [1, 2]
        .flatMap((index) => pickClearest(spots, index) ?? [])
        .sort(
          (a, b) =>
            RATING_ORDER[a.night.rating] - RATING_ORDER[b.night.rating] ||
            getCloudLevel(a.night) - getCloudLevel(b.night),
        );
  const updates = forecasts.flatMap((forecast) => forecast?.updatedAt.getTime() ?? []);
  return {
    dates: spots[0].nights.map(({ date }) => date),
    startsTonight,
    updatedAt: updates.length > 0 ? new Date(Math.min(...updates)) : null,
    spots,
    clearest,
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
