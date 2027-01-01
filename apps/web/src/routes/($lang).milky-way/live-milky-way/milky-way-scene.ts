import type { MilkyWayNight } from "@/lib/astronomy/milky-way";
import { getViewAxes, type ViewDirection } from "@/lib/live-sky/view-direction";

const RADIANS = Math.PI / 180;
/** 焦距；畫面較短的一邊是 100 */
export const FOCAL = 80;

// 鏡頭比銀河中心低一點，下方才看得到地面
const BELOW_CORE = 6;
const START_ALTITUDE = { min: 24, max: 70 };

/** 要畫的那一刻與銀河中心的位置；core 為 null 代表這裡整年都升不高 */
export interface ShownSky {
  date: string;
  time: number;
  core: ViewDirection | null;
  // 那一晚被月光蓋過，實際上看不到
  isMoonlit: boolean;
}

/** 選到的那一晚；銀河中心升不高時改用之後最近看得到的一晚，都沒有時才往前找 */
export function getShownSky(nights: MilkyWayNight[], index: number): ShownSky {
  const night = nights[index].best
    ? nights[index]
    : [...nights.slice(index), ...nights.slice(0, index).reverse()].find(({ reason }) => !reason);
  if (!night?.best) {
    const { date, noon, nextNoon } = nights[index];
    return { date, time: (noon + nextNoon) / 2, core: null, isMoonlit: false };
  }
  const { time, altitude, azimuth } = night.best;
  return {
    date: night.date,
    time,
    core: { altitude, azimuth },
    isMoonlit: night.reason === "moon",
  };
}

/** 一開始朝銀河中心看；沒有銀河中心時朝赤道那一側 */
export function getStartView({ core }: ShownSky, latitude: number): ViewDirection {
  if (!core) return { azimuth: latitude > 0 ? 180 : 0, altitude: 40 };
  return {
    azimuth: core.azimuth,
    altitude: Math.min(
      START_ALTITUDE.max,
      Math.max(START_ALTITUDE.min, core.altitude - BELOW_CORE),
    ),
  };
}

/** 某個方向在圖上的位置，往右與往下為正；在背後時為 null */
export function placeDirection(view: ViewDirection, { azimuth, altitude }: ViewDirection) {
  const [a, h] = [azimuth * RADIANS, altitude * RADIANS];
  const direction = [Math.cos(h) * Math.sin(a), Math.cos(h) * Math.cos(a), Math.sin(h)];
  const [x, y, z] = getViewAxes(view).map((axis) =>
    axis.reduce((sum, value, index) => sum + value * direction[index], 0),
  );
  if (z > -0.1) return null;
  return { x: (FOCAL * x) / -z, y: (FOCAL * y) / z };
}

/** 地平線的高度；地平線是大圓，投影後是直線 */
export const getHorizon = ({ altitude }: ViewDirection) => FOCAL * Math.tan(altitude * RADIANS);
