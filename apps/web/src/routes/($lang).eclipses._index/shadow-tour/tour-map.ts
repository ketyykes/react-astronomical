import { MAP_HEIGHT, MAP_WIDTH, type MapPoint, projectToMap } from "@/lib/astronomy/iss-track";
import { type BesselianElements, getAxisPoint } from "@/lib/eclipse-map/besselian";

import { getSpan } from "./tour-scene";

const STEPS = 48;
// 手機上地圖只有 320 像素寬，年份約占這麼大（地圖的單位）
const LABEL_WIDTH = 66;
const LABEL_HEIGHT = 36;
// 年份放在全食帶的上方或下方
const LABEL_OFFSET = 20;

// 年份離別的全食帶這麼遠才不會認錯
const CLEAR_DISTANCE = 40;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 10) / 10;

/** 全食帶的中心線在世界地圖上的位置 */
export function getMapTrack(elements: BesselianElements): MapPoint[] {
  const { begin, end } = getSpan(elements);
  return Array.from({ length: STEPS + 1 }, (_, index) => {
    // 影子在兩端走得很快，點要密一些
    const progress = (1 - Math.cos((Math.PI * index) / STEPS)) / 2;
    const hours = begin + (end - begin) * progress;
    const { x, y } = projectToMap(getAxisPoint(elements, hours));
    return { x: round(x), y: round(y) };
  });
}

/** 跨過地圖左右邊緣時分成兩段，另一段由對面接續 */
export function getTrackPath(track: MapPoint[]): string {
  let path = "";
  for (const [index, point] of track.entries()) {
    const previous = track[index - 1];
    const jump = previous ? point.x - previous.x : 0;
    if (!previous) {
      path += `M${point.x} ${point.y}`;
    } else if (Math.abs(jump) < MAP_WIDTH / 2) {
      path += `L${point.x} ${point.y}`;
    } else {
      const around = Math.sign(jump) * MAP_WIDTH;
      path += `L${round(point.x - around)} ${point.y}M${round(previous.x + around)} ${previous.y}L${point.x} ${point.y}`;
    }
  }
  return path;
}

/** 依序替每條全食帶找放年份的地方：不和其他年份重疊，離別的全食帶遠一點，也盡量靠近自己的中間 */
export function placeYears(tracks: MapPoint[][]): MapPoint[] {
  const placed: MapPoint[] = [];
  for (const track of tracks) {
    // 每兩點取一點就夠密，伺服器每次都要算
    const others = tracks.filter((other) => other !== track).flatMap(takeHalf);
    let best = { x: 0, y: 0, score: -Infinity };
    for (const [index, point] of takeHalf(track).entries()) {
      const away = Math.abs((index * 4) / STEPS - 1);
      for (const offset of [-LABEL_OFFSET, LABEL_OFFSET]) {
        const x = clamp(point.x, LABEL_WIDTH / 2, MAP_WIDTH - LABEL_WIDTH / 2);
        const y = clamp(point.y + offset, LABEL_HEIGHT / 2, MAP_HEIGHT - LABEL_HEIGHT / 2);
        const isCovered = placed.some(
          (other) => Math.abs(other.x - x) < LABEL_WIDTH && Math.abs(other.y - y) < LABEL_HEIGHT,
        );
        // 離別的線多遠（1 是看得出不屬於那條線）
        let space = 1;
        for (const other of others) {
          const distance = Math.sqrt((other.x - x) ** 2 + (other.y - y) ** 2);
          space = Math.min(space, distance / CLEAR_DISTANCE);
        }
        const score = space - away * away - (isCovered ? 10 : 0);
        if (score > best.score) best = { x, y, score };
      }
    }
    placed.push({ x: round(best.x), y: round(best.y) });
  }
  return placed;
}

const takeHalf = (track: MapPoint[]) => track.filter((_, index) => index % 2 === 0);
