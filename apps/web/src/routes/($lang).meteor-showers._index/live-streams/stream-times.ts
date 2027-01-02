import { STREAM_SHOWERS, type StreamId, type StreamShowerId } from "./stream-orbits";

const DAY = 86_400_000;
// 第一場之前、最後一場之後各多看幾天
const MARGIN = 20 * DAY;
// 離極大幾天之內，塵埃帶亮起來
const WIDTH = 5;
// 播放時每秒過幾天；文字寫「正穿過」的那幾天慢下來，才讀得完
const PLAY_RATE = 14;
const SLOWEST_RATE = 1;
// 離極大幾天之內，文字說「正穿過」，之後幾天內漸漸恢復速度
const INSIDE = 2;
const RECOVER = 5;
// 第一次看到時自動播放幾天，從英仙座看到獵戶座
const OPENING_DAYS = 72;

export interface StreamPeak {
  id: StreamShowerId;
  stream: StreamId;
  // 極大的時刻（毫秒）
  time: number;
}

/** 接下來一年的七場，依時間先後 */
export const getStreamPeaks = (showers: { id: string; peak: Date }[]): StreamPeak[] =>
  showers
    .flatMap(({ id, peak }) => {
      const shower = STREAM_SHOWERS.find((item) => item.id === id);
      return shower ? [{ ...shower, time: peak.getTime() }] : [];
    })
    .sort((a, b) => a.time - b.time);

export const getRange = (peaks: StreamPeak[]) => ({
  start: peaks[0].time - MARGIN,
  end: peaks[peaks.length - 1].time + MARGIN,
});

/** 離這個時刻最近的一場 */
export const getNearest = (peaks: StreamPeak[], time: number): StreamPeak =>
  peaks.reduce((best, peak) =>
    Math.abs(peak.time - time) < Math.abs(best.time - time) ? peak : best,
  );

/** 塵埃帶有多亮：極大時是 1，離得愈遠愈接近 0 */
export const getActivity = (peaks: StreamPeak[], time: number): number =>
  Math.exp(-(((getNearest(peaks, time).time - time) / DAY / WIDTH) ** 2));

export function getPlayRate(peaks: StreamPeak[], time: number): number {
  const away = Math.abs(getNearest(peaks, time).time - time) / DAY;
  const progress = Math.min(1, Math.max(0, (away - INSIDE) / RECOVER));
  return DAY * (SLOWEST_RATE + (PLAY_RATE - SLOWEST_RATE) * progress ** 2);
}

/** 第一次看到時自動播放的範圍：由靜態圖的英仙座開始；英仙座剛過、排在最後時，改從最近的一場之前開始 */
export function getOpening(peaks: StreamPeak[]): { start: number; end: number } {
  const perseids = peaks.find(({ id }) => id === "perseids")!.time;
  const isLast = perseids === peaks[peaks.length - 1].time;
  const start = isLast ? peaks[0].time - 10 * DAY : perseids;
  return { start, end: start + OPENING_DAYS * DAY };
}

/** 地球正穿過哪一場，或下一場還有幾天；最後一場也過了時 days 為 null */
export function getStatus(
  peaks: StreamPeak[],
  time: number,
): { peak: StreamPeak; isInside: boolean; days: number | null } {
  const nearest = getNearest(peaks, time);
  if (Math.abs(nearest.time - time) <= INSIDE * DAY) {
    return { peak: nearest, isInside: true, days: 0 };
  }
  const next = peaks.find((peak) => peak.time > time);
  if (!next) return { peak: nearest, isInside: false, days: null };
  return { peak: next, isInside: false, days: Math.round((next.time - time) / DAY) };
}
