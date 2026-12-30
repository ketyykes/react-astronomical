import { Body, MakeTime, Observer, Rotation_EQJ_HOR, SearchAltitude } from "astronomy-engine";

import type { IssPassPoint } from "@/lib/astronomy/iss-passes.server";
import { drawStars, type StarData } from "@/lib/astronomy/sky-frame";
import { toRowMajor } from "@/lib/astronomy/sky-frame.server";
import { type ChartPoint, projectDirection } from "@/lib/astronomy/sky-geometry";
// 恆星與星座資料取自 d3-celestial，授權見 star-data.LICENSE；座標為 J2000 赤道座標（度）
import starData from "@/lib/astronomy/star-data.json";
import {
  DARK_SKY_SUN_ALTITUDE,
  getHorizontalPosition,
  getNightStart,
  type NakedEyePlanet,
  PLANETS,
  toMinute,
} from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";

export type ConstellationId =
  | "and"
  | "aqr"
  | "aql"
  | "ari"
  | "aur"
  | "boo"
  | "cnc"
  | "cma"
  | "cap"
  | "cas"
  | "cen"
  | "cru"
  | "cyg"
  | "gem"
  | "her"
  | "leo"
  | "lib"
  | "lyr"
  | "oph"
  | "ori"
  | "peg"
  | "per"
  | "psc"
  | "sgr"
  | "sco"
  | "tau"
  | "uma"
  | "umi"
  | "vir";

export type NamedStarId =
  | "achernar"
  | "polaris"
  | "aldebaran"
  | "rigel"
  | "capella"
  | "betelgeuse"
  | "canopus"
  | "sirius"
  | "procyon"
  | "pollux"
  | "regulus"
  | "spica"
  | "arcturus"
  | "antares"
  | "vega"
  | "altair"
  | "deneb"
  | "fomalhaut";

export type { ChartPoint };

export interface SkyChart {
  time: Date;
  // 每顆星是長度為零的線段（`M x y h0`），需以 stroke 搭配 stroke-linecap="round" 畫出圓點，
  // 圓點直徑即 stroke-width；magnitude 為該級最亮的視星等，由亮到暗排列
  stars: { magnitude: number; path: string }[];
  constellationLines: string;
  constellationLabels: ({ id: ConstellationId } & ChartPoint)[];
  namedStars: ({ id: NamedStarId } & ChartPoint)[];
  planets: ({ id: NakedEyePlanet } & ChartPoint)[];
  moon: ChartPoint | null;
}

export interface ChartTrackMarker extends ChartPoint {
  time: Date;
}

export interface ChartTrack {
  // 依時間排列，包含起點、最高點與終點
  points: ChartPoint[];
  start: ChartTrackMarker;
  // 與起點或終點重疊時為 null，不另外標示
  peak: ChartTrackMarker | null;
  end: ChartTrackMarker;
}

// 白天造訪時，改畫太陽降到此仰角（度）時的星空
const EVENING_CHART_SUN_ALTITUDE = -12;
// 最高點與起點、終點的距離小於此值時，圖上會疊在一起；終點的箭頭比圓點長，需要更遠
const TRACK_START_SPACING = 5;
const TRACK_END_SPACING = 10;

/** 星圖要畫的時刻：天色夠暗時是現在，否則是今晚天剛黑的時候 */
export function getChartTime(now: Date, city: City): { time: Date; isLive: boolean } {
  const observer = new Observer(city.latitude, city.longitude, 0);
  if (getHorizontalPosition(Body.Sun, now, observer).altitude < DARK_SKY_SUN_ALTITUDE) {
    return { time: now, isLive: true };
  }

  // 從觀測夜的起點往後找，才會與日落、日出和行星清單描述同一個晚上。
  // 清單內的城市全年都會降到該仰角，不會是 null
  const evening = SearchAltitude(
    Body.Sun,
    observer,
    -1,
    getNightStart(now, city),
    1,
    EVENING_CHART_SUN_ALTITUDE,
  )!;
  return { time: toMinute(evening)!, isLive: false };
}

/** 即時星圖；白天時改為當晚的星空 */
export function getSkyChart(now: Date, city: City): SkyChart & { isLive: boolean } {
  const { time, isLive } = getChartTime(now, city);
  return { ...getSkyChartAt(time, city), isLive };
}

/** 指定時刻的星圖，不論當時天色是否已暗 */
export function getSkyChartAt(time: Date, city: City): SkyChart {
  const observer = new Observer(city.latitude, city.longitude, 0);
  const rotation = toRowMajor(Rotation_EQJ_HOR(MakeTime(time), observer));

  // 太陽系天體需計入觀測地視差（月球可達 1 度），不能只用旋轉矩陣換算
  function placeBody(body: Body): ChartPoint | null {
    const position = getHorizontalPosition(body, time, observer);
    return position.altitude < 0 ? null : projectDirection(position);
  }

  return {
    time,
    ...drawStars(starData as unknown as StarData, rotation),
    planets: PLANETS.flatMap(({ id, body }) => {
      const point = placeBody(body);
      return point ? [{ id, ...point }] : [];
    }),
    moon: placeBody(Body.Moon),
  };
}

/** 把過境期間的位置換算成星圖上的路徑；track 需依時間排列，peak 不必是其中一點 */
export function getChartTrack(track: IssPassPoint[], peak: IssPassPoint): ChartTrack {
  const positions = [
    ...track.filter(({ time }) => time < peak.time),
    peak,
    ...track.filter(({ time }) => time > peak.time),
  ].map(({ time, altitude, azimuth }) => ({ time, ...projectDirection({ altitude, azimuth }) }));

  const start = positions[0];
  const end = positions[positions.length - 1];
  const top = positions.find(({ time }) => time === peak.time)!;
  const isSeparate =
    Math.hypot(top.x - start.x, top.y - start.y) >= TRACK_START_SPACING &&
    Math.hypot(top.x - end.x, top.y - end.y) >= TRACK_END_SPACING;

  return {
    points: positions.map(({ x, y }) => ({ x, y })),
    start,
    peak: isSeparate ? top : null,
    end,
  };
}
