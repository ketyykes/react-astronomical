import { isSelectableDate } from "@/lib/calendar-date";
import { getLocalDate } from "@/lib/format-time";
import {
  getSightingClouds,
  isForecastPending,
  mayHaveForecast,
  type SightingClouds,
} from "@/lib/sun-spots/clouds.server";
import {
  getNextDate,
  getSighting,
  type Sighting,
  type Spot,
  SPOTS,
} from "@/lib/sun-spots/sightings.server";
import { getDelay, getMiniSkyline } from "@/lib/sun-spots/skyline.server";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";
import type { SunSpotId, SunSpotKind } from "@/lib/sun-spots/sun-spots";
import { getForecast, type WeatherForecast } from "@/lib/weather.server";

// 一次要等十幾份預報，來源慢時先列出時刻
const FORECAST_WAIT_MS = 2000;
// 海拔這麼高以上算在山上（公尺）
const HIGHLAND = 1000;

export interface SpotItem {
  id: SunSpotId;
  time: number;
  azimuth: number;
  // 和平坦的地平線差多少分鐘，正值代表被擋住
  delay: number;
  isHighland: boolean;
  // 縮圖裡天際線以下的範圍
  skyline: string;
  // 看得到太陽那時候的雲量；沒有預報時為 null
  clouds: SightingClouds | null;
}

export interface SpotGroup {
  kind: SunSpotKind;
  date: string;
  // 由早到晚
  items: SpotItem[];
  // 來源最早一筆更新預報的時刻；完全沒有預報時為 null
  cloudsUpdatedAt: Date | null;
  // 日子還早，之後才會有預報
  isForecastPending: boolean;
}

function getItem({
  spot,
  sighting,
  forecast,
}: {
  spot: Spot;
  sighting: Sighting;
  forecast: WeatherForecast | null;
}): SpotItem {
  return {
    id: spot.id,
    time: sighting.time,
    azimuth: sighting.azimuth,
    delay: getDelay(spot, sighting),
    isHighland: spot.elevation >= HIGHLAND,
    skyline: getMiniSkyline(spot, sighting),
    clouds: getSightingClouds(sighting.time, forecast),
  };
}

// 不在台灣本島上
const OFFSHORE: SunSpotId[] = ["ludao", "lanyu"];

/** 元旦最早看得到日出的地點，山上、平地與本島的平地各一個，以及常被拿來和新聞比較的阿里山 */
function getNewYearSunrise(date: string) {
  const entries = SPOTS.filter(({ kind }) => kind === "sunrise")
    .map((spot) => ({ spot, sighting: getSighting(spot, date) }))
    .sort((a, b) => a.sighting.exactTime - b.sighting.exactTime);
  // 每一種地形都一定有
  const find = (isMatch: (spot: Spot) => boolean) => {
    const { spot, sighting } = entries.find((entry) => isMatch(entry.spot))!;
    return { id: spot.id, time: sighting.time, delay: getDelay(spot, sighting) };
  };
  return {
    count: entries.length,
    high: find(({ elevation }) => elevation >= HIGHLAND),
    low: find(({ elevation }) => elevation < HIGHLAND),
    mainland: find(({ id, elevation }) => elevation < HIGHLAND && !OFFSHORE.includes(id)),
    alishan: find(({ id }) => id === "alishan"),
  };
}

export type NewYearSunrise = ReturnType<typeof getNewYearSunrise>;

type LoadForecast = (spot: Spot, now: Date) => Promise<WeatherForecast | null>;

async function getGroup(
  kind: SunSpotKind,
  now: Date,
  date: string | null,
  loadForecast: LoadForecast,
): Promise<SpotGroup> {
  const spots = SPOTS.filter((spot) => spot.kind === kind);
  const groupDate = date ?? getNextDate(spots, now);
  const entries = await Promise.all(
    spots.map(async (spot) => {
      const sighting = getSighting(spot, groupDate);
      const forecast = mayHaveForecast(sighting.time, now) ? await loadForecast(spot, now) : null;
      return { spot, sighting, forecast };
    }),
  );
  // 以沒有取整的時刻排，同一分鐘的先後才會正確
  entries.sort((a, b) => a.sighting.exactTime - b.sighting.exactTime);
  const items = entries.map(getItem);
  const updates = entries.flatMap(({ forecast }, index) =>
    forecast && items[index].clouds ? forecast.updatedAt.getTime() : [],
  );
  return {
    kind,
    date: groupDate,
    items,
    cloudsUpdatedAt: updates.length > 0 ? new Date(Math.min(...updates)) : null,
    isForecastPending: updates.length === 0 && isForecastPending(items[0].time, now),
  };
}

/** 每個地點在選擇的日子看得到太陽的時刻；沒有選擇或日期無效時，日出與日落各自用下一次 */
export async function getSpotList(
  now: Date,
  param: string | null,
  loadForecast: LoadForecast = (spot, now) => getForecast(spot, now, FORECAST_WAIT_MS),
) {
  const date = param !== null && isSelectableDate(param) ? param : null;
  const today = getLocalDate(now, TAIWAN_TIME_ZONE);
  const thisNewYear = `${today.slice(0, 4)}-01-01`;
  // 今天或之後的第一個元旦
  const newYear = today === thisNewYear ? today : `${Number(today.slice(0, 4)) + 1}-01-01`;
  const [sunrise, sunset] = await Promise.all([
    getGroup("sunrise", now, date, loadForecast),
    // 日落只有 7 個地點，雲量在各自的專頁；少取幾份，伺服器時間才夠
    getGroup("sunset", now, date, async () => null),
  ]);
  return {
    now,
    // 網址指定的日期
    date,
    // 下一次日出的日期，沒有指定日期時日期欄位使用
    nextDate: getNextDate(
      SPOTS.filter(({ kind }) => kind === "sunrise"),
      now,
    ),
    newYear,
    newYearSunrise: getNewYearSunrise(newYear),
    sunrise,
    sunset,
  };
}
