// 伺服器與瀏覽器共用，不可匯入天文函式庫與恆星資料
import {
  getRotation,
  getStarPosition,
  type SkyFrame,
  type StarData,
} from "@/lib/astronomy/sky-frame";
import type { SkyDirection } from "@/lib/astronomy/sky-geometry";
import type { NakedEyePlanet } from "@/lib/astronomy/tonight.server";
import { getViewAxes, placeDirection, type ViewDirection } from "@/lib/live-sky/view-direction";

const DEGREE = Math.PI / 180;
/** 焦距；畫面較短的一邊是 100 */
export const FOCAL = 80;
export const MAX_ALTITUDE = 70;
/** 月亮實際的寬度是半度，放大這麼多倍才看得出月相 */
export const MOON_SCALE = 5;
export const MOON_SIZE = FOCAL * 0.52 * DEGREE * MOON_SCALE;

export interface Point {
  x: number;
  y: number;
}

export type HighlightId = NakedEyePlanet | "moon" | "star";

/** 當晚天黑期間最高的時刻與位置 */
export interface Highlight extends ViewDirection {
  id: HighlightId;
  // 毫秒
  time: number;
}

/** 星座或恆星的名稱在畫面上的位置 */
export interface NamePoint extends Point {
  id: string;
  kind: "constellation" | "star";
}

/** 取到小數兩位，伺服器與瀏覽器寫出來的文字才會相同；toFixed 會保留 -0 的負號 */
export const round = (value: number) => Math.round(value * 100) / 100;

/** 看東西時略低一些，下方才看得到地面 */
export const lookAt = ({ azimuth, altitude }: ViewDirection): ViewDirection => ({
  azimuth,
  altitude: Math.min(60, Math.max(26, altitude - 12)),
});

/** 地平線的高度；地平線是大圓，投影後是直線 */
export const getHorizon = ({ altitude }: ViewDirection) => FOCAL * Math.tan(altitude * DEGREE);

/** 太陽愈低，看得到愈暗的星：日落時只有最亮的行星，低於地平線 6 度時到 2 等，約 13 度時到 6.5 等 */
export const getFaintest = (sunAltitude: number) =>
  Math.max(-3, Math.min(6.5, -2 - sunAltitude * 0.67));

/** 夜有多深：太陽低於地平線 6 度時是 0，16 度時是 1 */
export function getNightLevel(sunAltitude: number): number {
  const ratio = Math.max(0, Math.min(1, (-6 - sunAltitude) / 10));
  return ratio * ratio * (3 - 2 * ratio);
}

/** 鏡頭的三個方向換成 J2000 赤道座標，依序排成 9 個數字，與星圖用同一個旋轉矩陣 */
export function getNightAxes(view: ViewDirection, frame: SkyFrame, time: number): number[] {
  const rotation = getRotation(frame, time);
  return getViewAxes(view).flatMap(([east, north, up]) =>
    [0, 1, 2].map(
      (column) =>
        north * rotation[column] - east * rotation[3 + column] + up * rotation[6 + column],
    ),
  );
}

/** 由 start 往 target 的方向在畫面上的角度（度），0 是右邊、90 是下方；不在畫面前方時為 null */
export function getPlaneAngle(view: ViewDirection, start: SkyDirection, target: SkyDirection) {
  const from = placeDirection(view, start, FOCAL);
  // 沿著大圓走一小步
  const toward = placeDirection(view, step(start, target), FOCAL);
  if (!from || !toward) return null;
  return Math.atan2(toward.y - from.y, toward.x - from.x) / DEGREE;
}

const toVector = ({ azimuth, altitude }: SkyDirection) => [
  Math.cos(altitude * DEGREE) * Math.sin(azimuth * DEGREE),
  Math.cos(altitude * DEGREE) * Math.cos(azimuth * DEGREE),
  Math.sin(altitude * DEGREE),
];

function step(from: SkyDirection, to: SkyDirection): SkyDirection {
  const [a, b] = [toVector(from), toVector(to)];
  const along = a.reduce((sum, value, index) => sum + value * b[index], 0);
  const tangent = b.map((value, index) => value - along * a[index]);
  const length = Math.hypot(...tangent) || 1;
  const [east, north, up] = a.map((value, index) => value + (0.01 * tangent[index]) / length);
  return {
    azimuth: Math.atan2(east, north) / DEGREE,
    altitude: Math.atan2(up, Math.hypot(east, north)) / DEGREE,
  };
}

/** 畫面附近的星座與亮星名稱，亮星在前 */
export function getNames(
  data: Pick<StarData, "constellationLabels" | "namedStars">,
  view: ViewDirection,
  frame: SkyFrame,
  time: number,
): NamePoint[] {
  const place = (kind: NamePoint["kind"], items: [string, number, number][]) =>
    items.flatMap(([id, ra, dec]) => {
      const position = getStarPosition(frame, ra, dec, time);
      const point = position.altitude > 2 && placeDirection(view, position, FOCAL);
      return point && Math.abs(point.x) < 160 && Math.abs(point.y) < 60
        ? [{ id, kind, ...point }]
        : [];
    });
  return [...place("star", data.namedStars), ...place("constellation", data.constellationLabels)];
}

export interface PlacedText extends Point {
  text: string;
  // 放不下時改放的位置
  otherY?: number;
}

// 一個單位最少約 3.9 像素（手機），字級 14px
const UNIT_PIXELS = 3.9;
export const LINE_HEIGHT = 20 / UNIT_PIXELS;
const getTextWidth = (text: string) =>
  [...text].reduce((sum, letter) => sum + (letter > "\u2e80" ? 14 : 7.6), 6) / UNIT_PIXELS;

/** 依序放名稱，和前面的重疊時改放另一側，仍放不下就省略；x 是文字中央、y 是文字的上緣 */
export function dropOverlaps<Item extends PlacedText>(items: Item[]): Item[] {
  const placed: Item[] = [];
  for (const item of items) {
    const width = getTextWidth(item.text);
    const isFree = (y: number) =>
      placed.every(
        (other) =>
          Math.abs(other.x - item.x) > (width + getTextWidth(other.text)) / 2 ||
          Math.abs(other.y - y) > LINE_HEIGHT,
      );
    const y = [item.y, item.otherY].find((value) => value !== undefined && isFree(value));
    if (y !== undefined) placed.push({ ...item, y });
  }
  return placed;
}

/** 遠方的山丘，跟著方位移動；單位與畫面相同 */
export function getHills(view: ViewDirection): string {
  const points: string[] = [];
  for (let offset = -78; offset <= 78; offset += 2) {
    const azimuth = view.azimuth + offset;
    const a = azimuth * DEGREE;
    // 起伏以整圈為週期，轉一圈回來才接得上
    const altitude =
      2.1 + 0.9 * Math.sin(5 * a) + 0.5 * Math.sin(13 * a + 1) + 0.2 * Math.sin(31 * a);
    const point = placeDirection(view, { azimuth, altitude }, FOCAL);
    if (point) points.push(`${round(point.x)} ${round(point.y)}`);
  }
  return `M${points.join("L")}V999H-999z`;
}
