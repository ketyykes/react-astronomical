import type {
  EclipseSimulation,
  SimulationEventKey,
} from "@/lib/astronomy/eclipse-simulation.server";

export type SimulationPhase =
  | "before"
  | "penumbral"
  | "partial"
  | "total"
  | "annular"
  | "after"
  | SimulationEventKey;

/** 模擬中某一刻的畫面 */
export interface SimulationMoment {
  time: Date;
  x: number;
  y: number;
  coverage: number;
  altitude: number;
  // 天球北方在畫面上的方向，由上方順時針量（度）
  north: number;
  phase: SimulationPhase;
}

// 播放全程的時間；日食的全食只占全程一小部分，至少播放 3 秒才看得清楚
const PLAY_DURATION = 12_000;
const MIN_FULL_DURATION = 3000;
// 即時畫面在食既與生光前後放慢，才看得到鑽石環與貝里珠：範圍（格）與各自播放的時間
const LINGER_OUTSIDE = 0.3;
const LINGER_INSIDE = 0.12;
const LINGER_DURATION = 3500;

// 三角函式的最後幾位在伺服器與瀏覽器可能不同，取到小數 4 位讓兩邊輸出一致
function round(value: number): number {
  return Number(value.toFixed(4));
}

function interpolate(from: number, to: number, ratio: number): number {
  return from + (to - from) * ratio;
}

/** 兩個方向（度）之間，往較近的一邊轉 */
function interpolateAngle(from: number, to: number, ratio: number): number {
  return from + (((to - from + 540) % 360) - 180) * ratio;
}

function getEventIndex({ events }: EclipseSimulation, key: SimulationEventKey) {
  return events.find((event) => event.key === key)?.index;
}

/** 全食或環食階段的影格範圍，沒有時長度為 0 */
function getFullRange(simulation: EclipseSimulation) {
  const begin = getEventIndex(simulation, "totalBegin");
  const end = getEventIndex(simulation, "totalEnd");
  return begin !== undefined && end !== undefined ? { begin, end } : { begin: 0, end: 0 };
}

export function isAnnular({ type, coverRadius }: EclipseSimulation): boolean {
  return type === "solar" && coverRadius < 1;
}

function getPhase(simulation: EclipseSimulation, position: number): SimulationPhase {
  const { type, events } = simulation;
  const contact = events.find(({ index }) => index === position);
  if (contact) {
    return contact.key;
  }

  const isPenumbral = events.some(({ key }) => key === "penumbralBegin");
  const isBefore = position < events[0].index;
  const isAfter = position > events[events.length - 1].index;
  if (isBefore || isAfter) {
    // 月全食與月偏食由初虧畫到復圓，前後仍在半影食
    if (type === "lunar" && !isPenumbral) {
      return "penumbral";
    }
    return isBefore ? "before" : "after";
  }
  if (isPenumbral) {
    return "penumbral";
  }

  const full = getFullRange(simulation);
  if (position > full.begin && position < full.end) {
    return isAnnular(simulation) ? "annular" : "total";
  }
  return "partial";
}

/** 天空變暗的程度（0–1）；遮住大半時仍很亮，接近全食才急速變暗 */
export function getDarkness(coverage: number): number {
  return 0.3 * coverage + 0.7 * coverage ** 16;
}

/** 影格之間的畫面；position 為影格編號，可以有小數 */
export function getMoment(simulation: EclipseSimulation, position: number): SimulationMoment {
  const { frames } = simulation;
  const index = Math.floor(position);
  const ratio = position - index;
  const from = frames[index];
  const to = frames[Math.min(index + 1, frames.length - 1)];

  // 天體經過天頂附近時上方會急轉，以距離與角度內插，遮蔽者才不會抄近路穿過天體
  const distance = interpolate(Math.hypot(from.x, from.y), Math.hypot(to.x, to.y), ratio);
  const fromAngle = Math.atan2(from.y, from.x);
  const turn = Math.atan2(to.y, to.x) - fromAngle;
  const angle = fromAngle + Math.atan2(Math.sin(turn), Math.cos(turn)) * ratio;

  return {
    time: new Date(interpolate(Date.parse(from.time), Date.parse(to.time), ratio)),
    x: round(distance * Math.cos(angle)),
    y: round(distance * Math.sin(angle)),
    coverage: round(interpolate(from.coverage, to.coverage, ratio)),
    altitude: interpolate(from.altitude, to.altitude, ratio),
    north: interpolateAngle(from.north, to.north, ratio),
    phase: getPhase(simulation, position),
  };
}

/** 即時畫面放慢播放的範圍：太陽剛好被遮住與剛好露出來的前後 */
function getLingers(simulation: EclipseSimulation) {
  const { begin, end } = getFullRange(simulation);
  // 環食一直有一圈光，沒有鑽石環
  if (simulation.type === "lunar" || isAnnular(simulation) || begin === end) return [];
  return [
    { from: begin - LINGER_OUTSIDE, to: begin + LINGER_INSIDE },
    { from: end - LINGER_INSIDE, to: end + LINGER_OUTSIDE },
  ];
}

/** 播放 elapsed 毫秒後的位置，最多到最後一個影格；isLive 時在食既與生光前後放慢 */
export function advance(
  simulation: EclipseSimulation,
  position: number,
  elapsed: number,
  isLive = false,
): number {
  const last = simulation.frames.length - 1;
  const full = getFullRange(simulation);
  const fullFrames = full.end - full.begin;
  const fullDuration =
    fullFrames > 0 ? Math.max(MIN_FULL_DURATION, (PLAY_DURATION * fullFrames) / last) : 0;

  const lingers = isLive ? getLingers(simulation) : [];
  const linger = lingers.find(({ from, to }) => position >= from && position < to);
  if (linger) {
    return position + ((linger.to - linger.from) / LINGER_DURATION) * elapsed;
  }

  const isFull = position >= full.begin && position < full.end;
  const speed = isFull
    ? fullFrames / fullDuration
    : (last - fullFrames) / (PLAY_DURATION - fullDuration);
  const target = Math.min(last, position + speed * elapsed);
  // 每格時間很長時也不能整段跳過
  const skipped = lingers.find(({ from }) => position < from && target > from);
  return skipped?.from ?? target;
}
