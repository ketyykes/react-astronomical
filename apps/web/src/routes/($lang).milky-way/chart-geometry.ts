import type { Interval, MilkyWayNight } from "@/lib/astronomy/milky-way";

const MINUTE = 60_000;
const MINUTES_PER_DAY = 24 * 60;
// 圖的一端是傍晚 4 點，另一端是早上 8 點，都從當地正午起算（分鐘）
const FIRST_MINUTE = 4 * 60;
/** 圖上涵蓋的分鐘數 */
export const CHART_MINUTES = 16 * 60;
/** 標示時刻的位置：18、21、0、3、6 時 */
export const HOURS = [18, 21, 0, 3, 6].map((hour) => ({
  hour,
  minute: ((hour + 12) % 24) * 60 - FIRST_MINUTE,
}));
// 日光節約時間在凌晨調整；正午之後超過這麼久，改由隔天正午往回算
const CLOCK_CHANGE_MINUTE = 14 * 60;
// 線條相鄰兩晚相差超過這麼多時斷開，例如調整時鐘或超出圖的範圍
const MAX_STEP = 30;
// 標示之間、標示與圖的頭尾至少相隔這麼多晚，最窄的圖上文字才不會重疊或超出
const MIN_LABEL_DISTANCE = 55;
const LABEL_MARGIN = 35;

/** 時刻在圖上的位置（分鐘），依當地時鐘；可能超出範圍 */
export function getMinute(time: number, night: MilkyWayNight): number {
  const elapsed = (time - night.noon) / MINUTE;
  const minute =
    elapsed <= CLOCK_CHANGE_MINUTE ? elapsed : MINUTES_PER_DAY - (night.nextNoon - time) / MINUTE;
  return minute - FIRST_MINUTE;
}

function clamp(minute: number): number {
  return Math.round(Math.min(Math.max(minute, 0), CHART_MINUTES));
}

interface PathPoint {
  // 第幾晚
  index: number;
  minute: number;
  // 從這裡開始另一條線
  isStart: boolean;
}

/** 以相對座標寫成路徑：相鄰兩晚差不多，重複的數字多，網頁壓縮後小得多 */
function toPath(points: PathPoint[]): string {
  return points
    .map(({ index, minute, isStart }, order) => {
      const previous = points[order - 1] ?? { index: 0, minute: 0 };
      return `${isStart ? "m" : "l"}${index - previous.index} ${minute - previous.minute}`;
    })
    .join("");
}

/** 每一晚一條線段，座標是（第幾晚, 分鐘） */
export function getColumns(
  nights: MilkyWayNight[],
  getIntervals: (night: MilkyWayNight) => (Interval | null)[],
): string {
  const points: PathPoint[] = [];
  for (const [index, night] of nights.entries()) {
    for (const interval of getIntervals(night)) {
      if (!interval) continue;
      const ends = [interval.start, interval.end].map((time) => clamp(getMinute(time, night)));
      if (ends[0] >= ends[1]) continue;
      // 一條往下、一條往上，相鄰兩條的距離才短
      if (points.length % 4 === 2) ends.reverse();
      points.push(
        { index, minute: ends[0], isStart: true },
        { index, minute: ends[1], isStart: false },
      );
    }
  }
  return toPath(points);
}

/** 銀河中心升到或降到 10 度的時刻連成的線 */
export function getCoreLine(nights: MilkyWayNight[], edge: "start" | "end"): string {
  const points: PathPoint[] = [];
  let previous: number | null = null;
  for (const [index, night] of nights.entries()) {
    // 正午剛好在天上時，時段的起訖是正午，不是升落
    const limit = edge === "start" ? night.noon : night.nextNoon;
    const minutes = night.coreUp
      .filter((interval) => interval[edge] !== limit)
      .map((interval) => Math.round(getMinute(interval[edge], night)))
      .filter((minute) => minute >= 0 && minute <= CHART_MINUTES);
    const minute: number | null = minutes[0] ?? null;
    if (minute !== null) {
      const isConnected = previous !== null && Math.abs(minute - previous) <= MAX_STEP;
      points.push({ index, minute, isStart: !isConnected });
    }
    previous = minute;
  }
  return toPath(points);
}

export interface ChartLabel {
  key: "visible" | "moonlit" | "dark" | "day";
  index: number;
  minute: number;
}

const getLength = ({ start, end }: Interval) => end - start;
const getMiddle = ({ start, end }: Interval) => (start + end) / 2;
const getLongest = (intervals: Interval[]) =>
  intervals.reduce((longest, item) => (getLength(item) > getLength(longest) ? item : longest));

/** 連續符合條件的每一段，start 與 end 是頭尾兩晚 */
function getRuns(
  nights: MilkyWayNight[],
  isIncluded: (night: MilkyWayNight) => boolean,
): Interval[] {
  const runs: Interval[] = [];
  for (const [index, night] of nights.entries()) {
    if (!isIncluded(night)) continue;
    const last = runs.at(-1);
    if (last?.end === index - 1) {
      last.end = index;
    } else {
      runs.push({ start: index, end: index });
    }
  }
  return runs;
}

/** 直接標在圖上的文字，各選一處看得最清楚的地方 */
export function getChartLabels(nights: MilkyWayNight[]): ChartLabel[] {
  const labels: ChartLabel[] = [];
  const lastIndex = nights.length - 1 - LABEL_MARGIN;
  const isFree = (index: number) =>
    index >= LABEL_MARGIN &&
    index <= lastIndex &&
    labels.every((label) => Math.abs(label.index - index) >= MIN_LABEL_DISTANCE);

  /** 標在某一條的正中間；放得下的幾條裡選那一晚的時段最長的 */
  function addToStripe(key: "visible" | "moonlit", isIncluded: (night: MilkyWayNight) => boolean) {
    const [best] = getRuns(nights, isIncluded)
      .map((run) => Math.round(getMiddle(run)))
      .filter(isFree)
      .map((index) => ({ index, interval: getLongest(nights[index].darkCore) }))
      .sort((a, b) => getLength(b.interval) - getLength(a.interval));
    if (best) {
      const minute = getMinute(getMiddle(best.interval), nights[best.index]);
      labels.push({ key, index: best.index, minute });
    }
  }

  // 整晚都沒有月光的那幾晚
  addToStripe(
    "visible",
    ({ windows, darkCore }) =>
      windows.length > 0 &&
      windows[0].start === darkCore[0].start &&
      windows.at(-1)!.end === darkCore.at(-1)!.end,
  );
  addToStripe("moonlit", ({ reason }) => reason === "moon");

  // 全黑但銀河中心太低的部分，取最長一段裡最靠近中間的位置
  const isLow = ({ dark, reason }: MilkyWayNight) =>
    dark !== null && (reason === "sun" || reason === "low");
  const lowRuns = getRuns(nights, isLow);
  if (lowRuns.length > 0) {
    const middle = getMiddle(getLongest(lowRuns));
    const [index] = nights
      .map((_, item) => item)
      .filter((item) => isFree(item) && isLow(nights[item]))
      .sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
    if (index !== undefined) {
      const minute = getMinute(getMiddle(nights[index].dark!), nights[index]);
      labels.push({ key: "dark", index, minute });
    }
  }

  // 日落最晚的時候，白天的部分最寬
  let day = LABEL_MARGIN;
  for (let index = LABEL_MARGIN; index <= lastIndex; index++) {
    const { sunDown } = nights[index];
    const latest = nights[day].sunDown;
    if (
      sunDown &&
      latest &&
      getMinute(sunDown.start, nights[index]) > getMinute(latest.start, nights[day])
    ) {
      day = index;
    }
  }
  labels.push({ key: "day", index: day, minute: 50 });
  return labels;
}
