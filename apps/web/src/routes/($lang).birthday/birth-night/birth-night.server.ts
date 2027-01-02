import { Body, Observer, SearchRiseSet } from "astronomy-engine";

import { BIRTHDAY_STARS } from "@/lib/astronomy/birthday-stars";
import type { BirthdaySky } from "@/lib/astronomy/birthday.server";
import {
  getBodyPosition,
  getStarPosition,
  type SkyFrame,
  type StarData,
} from "@/lib/astronomy/sky-frame";
import { createSkyFrame } from "@/lib/astronomy/sky-frame.server";
import type { SkyDirection } from "@/lib/astronomy/sky-geometry";
// 恆星與星座資料取自 d3-celestial，授權見 star-data.LICENSE；座標為 J2000 赤道座標（度）
import starData from "@/lib/astronomy/star-data.json";
import { DARK_SKY_SUN_ALTITUDE, getLatestNoon, toMinute } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { placeDirection, type ViewDirection } from "@/lib/live-sky/view-direction";

import {
  FOCAL,
  getFaintest,
  getNames,
  type Highlight,
  lookAt,
  type NamePoint,
  type Point,
} from "./night-scene";

const DATA = starData as unknown as StarData;
const SAMPLE_STEP = 5 * 60_000;
const MIN_ALTITUDE = 10;
// 開場停下時太陽要低到這裡，才看得到星座；清單內的城市全年都會降到這個仰角
const OPENING_SUN_ALTITUDE = -12;
const STAR_MAGNITUDES = [0, 1, 2, 3];
// 很寬的螢幕也夠用的範圍，超過的星星不傳給瀏覽器
const HALF_WIDTH = 160;
const HALF_HEIGHT = 56;

export interface BirthNight {
  // 從日落到隔天日出
  frame: SkyFrame;
  // 星圖的時刻，以及那時看的方向（毫秒）
  chartTime: number;
  view: ViewDirection;
  // 第一次播放停下的時刻；高緯度的夏天，星圖的時刻天還沒黑，要再晚一點
  openingEnd: number;
  // 星圖的時刻與 openingEnd 都看得到生日星，畫面會朝它看
  isStarInView: boolean;
  // 依最高的時刻排列
  highlights: Highlight[];
  // 生日星的 J2000 赤道座標（度）與視星等
  star: { ra: number; dec: number; magnitude: number };
  // 星圖的時刻朝 view 看的靜態畫面；stars 由亮到暗分級
  still: { stars: string[]; lines: string; names: NamePoint[] };
}

const round = (value: number) => Math.round(value * 10) / 10;

/** 出生那晚從當地抬頭看的天空 */
export function getBirthNight(
  { date, chart, planets, star: birthdayStar }: BirthdaySky,
  city: City,
): BirthNight {
  const observer = new Observer(city.latitude, city.longitude, 0);
  // 與 getBirthdaySky() 相同，當天正午
  const noon = getLatestNoon(new Date(`${date}T23:00:00Z`), city);
  // 清單內的城市全年都有日出與日落，不會是 null
  const [start, end] = [-1, 1].map((direction) =>
    toMinute(SearchRiseSet(Body.Sun, observer, direction, noon, 1))!.getTime(),
  );
  const frame = createSkyFrame(start, end, city);
  const chartTime = chart.time.getTime();
  const {
    rightAscension: ra,
    declination: dec,
    magnitude,
  } = BIRTHDAY_STARS.find(({ id }) => id === birthdayStar.id)!;
  const getStar = (time: number) => getStarPosition(frame, ra, dec, time);

  const isDark = (time: number) =>
    getBodyPosition(frame, "sun", time).altitude <= DARK_SKY_SUN_ALTITUDE;
  // 較暗的生日星，天色要更暗才看得到
  const isStarVisible = (time: number) =>
    isDark(time) && getFaintest(getBodyPosition(frame, "sun", time).altitude) >= magnitude + 0.5;

  let openingEnd = chartTime;
  while (getBodyPosition(frame, "sun", openingEnd).altitude > OPENING_SUN_ALTITUDE) {
    openingEnd += SAMPLE_STEP;
  }

  const highlights = [
    findBest("moon", frame, isDark, (time) => getBodyPosition(frame, "moon", time)),
    ...planets.map(({ id, bestTime, altitude, azimuth }) => ({
      id,
      time: bestTime.getTime(),
      altitude,
      azimuth,
    })),
    findBest("star", frame, isStarVisible, getStar),
  ]
    .filter((item) => item !== null)
    .sort((a, b) => a.time - b.time);

  // 星圖的時刻看得到生日星就朝它看，其次是月亮，都沒有時朝赤道那一側
  const target = [getStar(chartTime), getBodyPosition(frame, "moon", chartTime)].find(
    ({ altitude }) => altitude >= MIN_ALTITUDE,
  );
  const view = lookAt(target ?? { azimuth: city.latitude > 0 ? 180 : 0, altitude: 45 });

  return {
    frame,
    chartTime,
    view,
    openingEnd,
    isStarInView: [chartTime, openingEnd].every((time) => getStar(time).altitude >= MIN_ALTITUDE),
    highlights,
    star: { ra, dec, magnitude },
    still: drawStill(frame, view, chartTime),
  };
}

/** 天色夠暗的期間最高的時刻；不到 10 度高時為 null */
function findBest(
  id: Highlight["id"],
  frame: SkyFrame,
  isVisible: (time: number) => boolean,
  getPosition: (time: number) => SkyDirection,
): Highlight | null {
  let best: Highlight | null = null;
  for (let time = frame.start; time <= frame.end; time += SAMPLE_STEP) {
    if (!isVisible(time)) continue;
    const position = getPosition(time);
    if (position.altitude >= Math.max(MIN_ALTITUDE, best?.altitude ?? 0)) {
      best = { id, time, ...position };
    }
  }
  return best;
}

function drawStill(frame: SkyFrame, view: ViewDirection, time: number): BirthNight["still"] {
  const place = (ra: number, dec: number): Point | null => {
    const point = placeDirection(view, getStarPosition(frame, ra, dec, time), FOCAL);
    return point && { x: round(point.x), y: round(point.y) };
  };
  const isInside = ({ x, y }: Point) => Math.abs(x) <= HALF_WIDTH && Math.abs(y) <= HALF_HEIGHT;

  const stars = STAR_MAGNITUDES.map(() => "");
  for (const [ra, dec, magnitude] of DATA.stars) {
    if (magnitude >= STAR_MAGNITUDES.length) continue;
    const point = place(ra, dec);
    if (point && isInside(point)) {
      stars[Math.max(0, Math.floor(magnitude))] += `M${point.x} ${point.y}h0`;
    }
  }

  let lines = "";
  for (const line of DATA.constellationLines) {
    const points = line.map(([ra, dec]) => place(ra, dec));
    for (const [index, to] of points.entries()) {
      const from = points[index - 1];
      if (!from || !to || !(isInside(from) || isInside(to))) continue;
      // 和前一段相連時接著畫
      const head = `${from.x} ${from.y}`;
      lines += `${lines.endsWith(head) ? "" : `M${head}`}L${to.x} ${to.y}`;
    }
  }

  const names = getNames(DATA, view, frame, time).map((name) => ({
    ...name,
    x: round(name.x),
    y: round(name.y),
  }));
  return { stars, lines, names };
}
