import { isSelectableDate } from "@/lib/calendar-date";
import { getSightingClouds } from "@/lib/sun-spots/clouds.server";
import { getNextDate, getSighting, type Spot, SPOTS } from "@/lib/sun-spots/sightings.server";
import { getDelay, getSkylineFigure } from "@/lib/sun-spots/skyline.server";
import type { WeatherForecast } from "@/lib/weather.server";

const HOUR = 3_600_000;
// 逐時的雲量預報大約有兩天半，超過兩天的可能還沒有
const FORECAST_START_MS = 48 * HOUR;
const FORECAST_END_MS = 72 * HOUR;
const YEAR_TABLE_DAYS = ["01", "11", "21"];

/** 網址的日期；沒有或無效時是下一次看得到日出（日落）的日子 */
function resolveDate(spot: Spot, now: Date, param: string | null): string {
  return param !== null && isSelectableDate(param) ? param : getNextDate([spot], now);
}

/** 選擇的日子有沒有可能已經有雲量預報，沒有時不必向來源請求 */
export function needsForecast(spot: Spot, now: Date, param: string | null): boolean {
  const wait = getSighting(spot, resolveDate(spot, now, param)).time - now.getTime();
  return wait > -HOUR && wait < FORECAST_END_MS;
}

export function getSpotDetails(
  spot: Spot,
  now: Date,
  param: string | null,
  forecast: WeatherForecast | null,
) {
  const { id, kind, latitude, longitude, elevation } = spot;
  const date = resolveDate(spot, now, param);
  const sighting = getSighting(spot, date);
  const clouds = getSightingClouds(sighting.time, forecast);
  const cloudsUpdatedAt = clouds && forecast ? forecast.updatedAt : null;
  const side = kind === "sunrise" ? sighting.day.morning : sighting.day.evening;
  // 沒有指定日期時，12 月起列下一年：年底查日出的人多半在看明年
  const year = Number(date.slice(0, 4)) + (param === null && date.slice(5, 7) === "12" ? 1 : 0);

  const siblings = SPOTS.filter((item) => item.kind === kind);
  const index = siblings.indexOf(spot);
  return {
    id,
    kind,
    latitude,
    longitude,
    elevation,
    now,
    date,
    // 網址指定的日期，連到其他地點時帶過去；沒有指定時為 null
    selectedDate: param === date ? param : null,
    nextDate: getNextDate([spot], now),
    time: sighting.time,
    azimuth: sighting.azimuth,
    altitude: sighting.altitude,
    landmark: sighting.landmark,
    flatTime: sighting.flatTime,
    delay: getDelay(spot, sighting),
    // 台灣每天都有民用曙暮光與黃金時刻
    civilTime: side.civil!,
    goldenTime: side.golden!,
    clouds,
    cloudsUpdatedAt,
    // 日子還早，之後才會有預報
    isForecastPending: !clouds && sighting.time - now.getTime() > FORECAST_START_MS,
    skyline: getSkylineFigure(spot, sighting),
    year: {
      year,
      // 每個月 1 日、11 日與 21 日的時刻
      months: Array.from({ length: 12 }, (_, month) =>
        YEAR_TABLE_DAYS.map(
          (day) => getSighting(spot, `${year}-${String(month + 1).padStart(2, "0")}-${day}`).time,
        ),
      ),
      days: YEAR_TABLE_DAYS.map(Number),
    },
    previous: siblings.at(index - 1)!.id,
    next: siblings[(index + 1) % siblings.length].id,
  };
}

export type SpotDetails = ReturnType<typeof getSpotDetails>;
