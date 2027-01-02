import track from "./ride-track.json";

/** 可以看的時刻（秒），起飛是 0 */
export const START = -8;
export const END = 700;
/** 五個階段發生在起飛後幾秒；時刻取自國家太空中心公布的時間與直播紀錄 */
export const STAGES = [
  { id: "liftoff", time: 0 },
  { id: "separation", time: 155 },
  { id: "fairing", time: 179 },
  { id: "orbit", time: 558 },
  { id: "deploy", time: 678 },
] as const;
export type StageId = (typeof STAGES)[number]["id"];
/** 按下各階段時從哪一秒播到哪一秒，才看得到分開的過程 */
export const CLIPS: Record<StageId, [from: number, to: number]> = {
  liftoff: [-3, 16],
  separation: [153, 166],
  fairing: [177, 187],
  orbit: [552, 562],
  deploy: [675, 693],
};

export interface Ride {
  // 高度與沿地面飛了多遠（公里）
  altitude: number;
  downrange: number;
  // 相對於地面的速度（公尺／秒）
  speed: number;
  // 飛行方向和地面的夾角（度）
  angle: number;
}

/** 經過相鄰四點的平滑曲線 */
function blend(a: number, b: number, c: number, d: number, t: number): number {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

/** 起飛後某一秒的高度、速度與位置 */
export function getRide(time: number): Ride {
  const index = Math.min(track.length - 2, Math.max(0, track.findIndex(([at]) => at > time) - 1));
  const row = (offset: number) => track[Math.min(track.length - 1, Math.max(0, index + offset))];
  const [from, to] = [row(0)[0], row(1)[0]];
  const ratio = Math.min(1, Math.max(0, (time - from) / (to - from)));
  // 前後的間隔一樣長時才用曲線，否則用直線，才不會凸出去
  const isEven = row(-1)[0] - from === from - to && row(2)[0] - to === to - from;
  const read = (column: number) => {
    const [b, c] = [row(0)[column], row(1)[column]];
    if (!isEven) return b + (c - b) * ratio;
    return Math.max(0, blend(row(-1)[column], b, c, row(2)[column], ratio));
  };
  return { altitude: read(1), speed: read(2), downrange: read(3), angle: read(4) };
}

/** 某一秒正在做什麼；分開的瞬間多停幾秒才讀得到 */
export function getPhase(time: number) {
  if (time < 0) return "waiting";
  if (time < 150) return "first";
  if (time < 163) return "apart";
  if (time < 179) return "second";
  if (time < 192) return "fairing";
  if (time < 558) return "second";
  if (time < 678) return "coast";
  return "deploy";
}
