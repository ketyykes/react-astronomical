import { getStarPosition, type SkyFrame, type StarData } from "@/lib/astronomy/sky-frame";
import { FOCAL, getNames, type NamePoint, type Point } from "@/lib/live-sky/night-scene";
import { placeDirection, type ViewDirection } from "@/lib/live-sky/view-direction";

/** 靜態畫面各級恆星的視星等，從這個數字到下一個整數 */
export const STILL_MAGNITUDES = [0, 1, 2, 3];
// 很寬的螢幕也夠用的範圍，超過的星星不傳給瀏覽器
const HALF_WIDTH = 160;
const HALF_HEIGHT = 56;

/** 往一個方向看的靜態星空；stars 由亮到暗分級 */
export interface StillSky {
  stars: string[];
  lines: string;
  names: NamePoint[];
}

const round = (value: number) => Math.round(value * 10) / 10;

/** 某一刻往 view 看到的恆星、連線與名稱 */
export function drawStillSky(
  data: StarData,
  frame: SkyFrame,
  view: ViewDirection,
  time: number,
): StillSky {
  const place = (ra: number, dec: number): Point | null => {
    const point = placeDirection(view, getStarPosition(frame, ra, dec, time), FOCAL);
    return point && { x: round(point.x), y: round(point.y) };
  };
  const isInside = ({ x, y }: Point) => Math.abs(x) <= HALF_WIDTH && Math.abs(y) <= HALF_HEIGHT;

  const stars = STILL_MAGNITUDES.map(() => "");
  for (const [ra, dec, magnitude] of data.stars) {
    if (magnitude >= STILL_MAGNITUDES.length) continue;
    const point = place(ra, dec);
    if (point && isInside(point)) {
      stars[Math.max(0, Math.floor(magnitude))] += `M${point.x} ${point.y}h0`;
    }
  }

  let lines = "";
  for (const line of data.constellationLines) {
    const points = line.map(([ra, dec]) => place(ra, dec));
    for (const [index, to] of points.entries()) {
      const from = points[index - 1];
      if (!from || !to || !(isInside(from) || isInside(to))) continue;
      // 和前一段相連時接著畫
      const head = `${from.x} ${from.y}`;
      lines += `${lines.endsWith(head) ? "" : `M${head}`}L${to.x} ${to.y}`;
    }
  }

  const names = getNames(data, view, frame, time).map((name) => ({
    ...name,
    x: round(name.x),
    y: round(name.y),
  }));
  return { stars, lines, names };
}
