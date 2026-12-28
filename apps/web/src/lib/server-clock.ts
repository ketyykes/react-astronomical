/** Worker 入口以這個名稱的 Server-Timing 送出伺服器的時刻，見 workers/app.ts */
export const SERVER_NOW_METRIC = "server-now";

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
 * 頁面可能來自伺服器的快取，送達時已經過了幾分鐘，因此與伺服器現在的時刻比較，裝置時鐘不準也不影響。
 * 不知道伺服器的時刻時，從呼叫當下起算。
 */
export function createElapsedTimer(since: Date): () => number {
  const offset = getClockOffset() ?? since.getTime() - Date.now();
  return () => Math.max(0, Date.now() + offset - since.getTime());
}
