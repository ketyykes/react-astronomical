import { getChartTime } from "@/lib/astronomy/sky-chart.server";
import { drawSky, type StarData } from "@/lib/astronomy/sky-frame";
import { createSkyFrame } from "@/lib/astronomy/sky-frame.server";
import { getNoonToNoon, parseMoment, toInstant, toLocalMoment } from "@/lib/astronomy/sky-time";
import { findDarkness, getSkyLight, getSkyView, isDarkEnough } from "@/lib/astronomy/sky-view";
// 恆星與星座資料取自 d3-celestial，授權見 star-data.LICENSE
import starData from "@/lib/astronomy/star-data.json";
import { resolveCity } from "@/lib/cities";
import { drawStillSky } from "@/lib/live-sky/still-sky";

import { getStartView } from "./look-up/look-up-scene";

/** 某一刻的星空；沒有指定時，天色夠暗就用現在，否則用今晚天剛黑的時候 */
export function getSkyPage(now: Date, params: URLSearchParams) {
  const city = resolveCity(params.get("city"));
  const requested = parseMoment(params);
  const fallback = getChartTime(now, city);
  let time = requested ? toInstant(requested, city.timeZone) : fallback.time.getTime();
  const { start, end } = getNoonToNoon(toLocalMoment(time, city.timeZone), city.timeZone);

  const frame = createSkyFrame(start, end, city);
  // 只有日期時看晚上 9 點；夏天緯度高的地方那時天還亮，改看天色夠暗的時候
  if (requested && !params.has("time") && !isDarkEnough(getSkyLight(frame, time))) {
    time = findDarkness(frame, time) ?? time;
  }
  const stars = starData as unknown as StarData;
  const view = getSkyView(stars, frame, time);
  const startView = getStartView(view, frame, time);
  return {
    city,
    now,
    time,
    // 沒有指定時刻、而且現在就看得到星星
    isLive: requested === null && fallback.isLive,
    frame,
    chart: drawSky(stars, frame, time),
    view,
    // 抬頭看的天空：一開始的方向與靜態畫面
    startView,
    still: drawStillSky(stars, frame, startView, time),
  };
}

export type SkyPage = ReturnType<typeof getSkyPage>;
