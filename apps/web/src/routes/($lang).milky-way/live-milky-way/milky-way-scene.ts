import type { MilkyWayNight } from "@/lib/astronomy/milky-way";
import type { ViewDirection } from "@/lib/live-sky/view-direction";

const RADIANS = Math.PI / 180;
/** 焦距；畫面較短的一邊是 100 */
export const FOCAL = 80;

// 鏡頭比銀河中心低一點，下方才看得到地面
const BELOW_CORE = 6;
export const MAX_ALTITUDE = 70;
const MIN_START_ALTITUDE = 24;

/**
 * 畫的是哪一晚：visible 是選到的那一晚；moonlit 也是，但被月光蓋過；later 與 earlier 是那一晚銀河中心升不高，
 * 改畫之後或之前最近看得到的一晚；low 是這裡整年都看不到，畫選到的那一晚半夜
 */
type ShownKind = "visible" | "moonlit" | "later" | "earlier" | "low";

/** 要畫的那一刻與銀河中心的位置；kind 為 low 時 core 為 null */
export interface ShownSky {
  kind: ShownKind;
  date: string;
  time: number;
  core: ViewDirection | null;
}

/** 選到的那一晚；銀河中心升不高時改用之後最近看得到的一晚，都沒有時才往前找 */
export function getShownSky(nights: MilkyWayNight[], index: number): ShownSky {
  const selected = nights[index];
  const isVisible = ({ reason }: MilkyWayNight) => !reason;
  if (selected.best) return show(selected, selected.reason ? "moonlit" : "visible");

  const later = nights.slice(index).find(isVisible);
  if (later) return show(later, "later");

  const earlier = nights.slice(0, index).reverse().find(isVisible);
  if (earlier) return show(earlier, "earlier");

  const { date, noon, nextNoon } = selected;
  return { kind: "low", date, time: (noon + nextNoon) / 2, core: null };
}

function show({ date, best }: MilkyWayNight, kind: ShownKind): ShownSky {
  const { time, altitude, azimuth } = best!;
  return { kind, date, time, core: { altitude, azimuth } };
}

/** 一開始朝銀河中心看；沒有銀河中心時朝赤道那一側 */
export function getStartView({ core }: ShownSky, latitude: number): ViewDirection {
  if (!core) return { azimuth: latitude > 0 ? 180 : 0, altitude: 40 };
  return {
    azimuth: core.azimuth,
    altitude: Math.min(MAX_ALTITUDE, Math.max(MIN_START_ALTITUDE, core.altitude - BELOW_CORE)),
  };
}

/** 地平線的高度；地平線是大圓，投影後是直線 */
export const getHorizon = ({ altitude }: ViewDirection) => FOCAL * Math.tan(altitude * RADIANS);
