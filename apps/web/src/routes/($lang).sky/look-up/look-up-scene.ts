// 伺服器與瀏覽器共用，不可匯入天文函式庫與恆星資料
import { getBodyPosition, type SkyFrame } from "@/lib/astronomy/sky-frame";
import { isDarkEnough, type SkySide, type SkyView } from "@/lib/astronomy/sky-view";
import { FOCAL, lookAt, type Point } from "@/lib/live-sky/night-scene";
import { placeDirection, type ViewDirection } from "@/lib/live-sky/view-direction";

/** 可以一路抬到頭頂 */
export const MAX_ALTITUDE = 90;
// 一開始看的東西接近頭頂時，方位標還看得到
const START_MAX_ALTITUDE = 78;
// 往東南西北看時抬頭多高，下方才看得到地面
const SIDE_ALTITUDE = 25;
const SIDE_AZIMUTHS = { n: 0, e: 90, s: 180, w: 270 } as const;

/** 一開始看的方向：天色夠暗時是看起來最亮的那顆，還亮時是太陽；都沒有時朝赤道那一側 */
export function getStartView(
  { light, brightest }: Pick<SkyView, "light" | "brightest">,
  frame: SkyFrame,
  time: number,
): ViewDirection {
  if (!isDarkEnough(light)) return lookAt(getBodyPosition(frame, "sun", time), START_MAX_ALTITUDE);
  return lookAt(
    brightest[0] ?? { azimuth: frame.latitude > 0 ? 180 : 0, altitude: 45 },
    START_MAX_ALTITUDE,
  );
}

/** 轉到某一邊；看頭頂時維持原來的方位 */
export function getSideView(side: SkySide, { azimuth }: ViewDirection): ViewDirection {
  if (side === "overhead") return { azimuth, altitude: MAX_ALTITUDE };
  return { azimuth: SIDE_AZIMUTHS[side], altitude: SIDE_ALTITUDE };
}

/** 在畫面裡的八個方位，標在地平線下方；另外是頭頂 */
export function getBearings(view: ViewDirection): (Point & { azimuth: number | null })[] {
  const isInside = ({ x, y }: Point) => Math.abs(x) < 160 && Math.abs(y) < 48;
  const marks = [0, 45, 90, 135, 180, 225, 270, 315].map((azimuth) => ({
    azimuth,
    point: placeDirection(view, { azimuth, altitude: -1 }, FOCAL),
  }));
  return [
    ...marks,
    { azimuth: null, point: placeDirection(view, { azimuth: 0, altitude: 90 }, FOCAL) },
  ].flatMap(({ azimuth, point }) => (point && isInside(point) ? [{ azimuth, ...point }] : []));
}

type Color = [number, number, number];

// 太陽在各個仰角時，靜態畫面上緣與地平線的顏色；是示意，即時畫面才依大氣計算
const STILL_SKY: [number, Color, Color][] = [
  [-16, [10, 16, 36], [34, 52, 90]],
  [-6, [20, 36, 78], [104, 100, 130]],
  [0, [44, 78, 138], [226, 166, 126]],
  [20, [44, 104, 176], [164, 204, 234]],
];

/** 靜態畫面的天色 */
export function getStillSky(sunAltitude: number): string {
  const altitude = Math.max(STILL_SKY[0][0], Math.min(STILL_SKY.at(-1)![0], sunAltitude));
  const index = Math.max(
    1,
    STILL_SKY.findIndex(([level]) => altitude <= level),
  );
  const [low, high] = [STILL_SKY[index - 1], STILL_SKY[index]];
  const ratio = (altitude - low[0]) / (high[0] - low[0]);
  const [top, bottom] = [1, 2].map((part) => {
    const [from, to] = [low[part], high[part]] as [Color, Color];
    return `rgb(${from.map((value, channel) => Math.round(value + (to[channel] - value) * ratio)).join(" ")})`;
  });
  return `linear-gradient(${top}, ${bottom} 88%)`;
}
