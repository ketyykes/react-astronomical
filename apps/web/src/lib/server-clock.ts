/** Worker 入口以這個名稱的 Server-Timing 送出伺服器的時刻，見 workers/app.ts */
export const SERVER_NOW_METRIC = "server-now";

// 含有即時數值的頁面最久會存放多久，與 workers/page-cache.ts 的 ERROR_FALLBACK_MS 相同
const MAX_CACHED_MS = 30 * 60_000;

// 伺服器與裝置時鐘的差距；整個分頁共用，換頁時不必重算
let clockOffset: number | null | undefined;

function getClockOffset(): number | null {
  if (clockOffset === undefined) {
    const [navigation] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    // 較舊的瀏覽器沒有 serverTiming；開發伺服器不送這個標頭
    const metric = navigation?.serverTiming?.find(({ name }) => name === SERVER_NOW_METRIC);
    clockOffset = metric
      ? metric.duration - (performance.timeOrigin + navigation.responseStart)
      : null;
  }
  return clockOffset;
}

/**
 * 回傳取得「since 之後經過多少毫秒」的函式；since 是伺服器產生資料的時刻。
 *
 * 頁面可能來自快取，送達時已經過了幾分鐘。快取由 Cloudflare 直接送出，無法附上送出的時刻，因此經過的時間在
 * 快取的期限內就相信裝置時鐘；超出時代表裝置時鐘不準，改用伺服器回應的時刻，都沒有時從呼叫當下起算。
 */
export function createElapsedTimer(since: Date): () => number {
  const elapsed = Date.now() - since.getTime();
  const isClockPlausible = elapsed >= 0 && elapsed <= MAX_CACHED_MS;
  const offset = isClockPlausible ? 0 : (getClockOffset() ?? -elapsed);
  return () => Math.max(0, Date.now() + offset - since.getTime());
}
