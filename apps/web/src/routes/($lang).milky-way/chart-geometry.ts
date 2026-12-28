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
// 兩個標示至少相隔這麼多晚
const MIN_LABEL_DISTANCE = 35;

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

/** 每一晚一條線段，座標是（第幾晚, 分鐘） */
export function getColumns(
  nights: MilkyWayNight[],
  getIntervals: (night: MilkyWayNight) => (Interval | null)[],
): string {
  return nights
    .flatMap((night, index) =>
      getIntervals(night).map((interval) => {
        if (!interval) return "";
        const start = clamp(getMinute(interval.start, night));
        const end = clamp(getMinute(interval.end, night));
        return start < end ? `M${index} ${start}V${end}` : "";
      }),
    )
    .join("");
}

/** 銀河中心升到或降到 10 度的時刻連成的線 */
export function getCoreLine(nights: MilkyWayNight[], edge: "start" | "end"): string {
  let path = "";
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
      path += `${isConnected ? "L" : "M"}${index} ${minute}`;
    }
    previous = minute;
  }
  return path;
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

/** 直接標在圖上的文字，各選一處看得最清楚的地方 */
export function getChartLabels(nights: MilkyWayNight[]): ChartLabel[] {
  const labels: ChartLabel[] = [];
  const add = (key: ChartLabel["key"], index: number, interval: Interval) =>
    labels.push({ key, index, minute: getMinute(getMiddle(interval), nights[index]) });
  /** 分數最高的一晚；分數為 0 的不算 */
  const findBest = (getScore: (night: MilkyWayNight, index: number) => number) => {
    const scores = nights.map(getScore);
    const highest = Math.max(...scores);
    return highest > 0 ? scores.indexOf(highest) : null;
  };

  const visible = findBest(({ minutes }) => minutes);
  if (visible !== null) {
    add("visible", visible, getLongest(nights[visible].windows));
    // 標在另一次滿月，太近會疊在一起
    const moonlit = findBest(({ reason, darkCore }, index) => {
      const distance = Math.abs(index - visible);
      return reason === "moon" && distance >= MIN_LABEL_DISTANCE
        ? getLength(getLongest(darkCore)) / distance
        : 0;
    });
    if (moonlit !== null) add("moonlit", moonlit, getLongest(nights[moonlit].darkCore));
  }

  const dark = getMiddleOfLongestRun(
    nights,
    (night) => night.dark !== null && (night.reason === "sun" || night.reason === "low"),
  );
  if (dark !== null) add("dark", dark, nights[dark].dark!);

  // 日落最晚的時候，白天的部分最寬
  const edge = 20;
  const day = nights.reduce((latest, night, index) => {
    if (index < edge || index >= nights.length - edge || !night.sunDown) return latest;
    const sunset = getMinute(night.sunDown.start, night);
    const current = nights[latest].sunDown;
    return !current || sunset > getMinute(current.start, nights[latest]) ? index : latest;
  }, edge);
  labels.push({ key: "day", index: day, minute: 50 });
  return labels;
}

/** 連續符合條件最久的一段的中間；太短放不下文字時為 null */
function getMiddleOfLongestRun(
  nights: MilkyWayNight[],
  isIncluded: (night: MilkyWayNight) => boolean,
): number | null {
  const minimum = 30;
  let best = { start: 0, length: 0 };
  let start = 0;
  for (const [index, night] of nights.entries()) {
    if (!isIncluded(night)) {
      start = index + 1;
    } else if (index + 1 - start > best.length) {
      best = { start, length: index + 1 - start };
    }
  }
  return best.length < minimum ? null : best.start + Math.floor(best.length / 2);
}
