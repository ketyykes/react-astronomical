import { useEffect, useState } from "react";

/** 畫面載入後經過的毫秒數，預設每秒更新；since 是伺服器的載入時刻，改變時重新起算 */
export function useElapsedMs(since: Date, interval = 1000): number {
  // 首次渲染與伺服器一致
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    // 只取裝置時鐘的差值，時鐘不準也不影響；分頁隱藏或裝置睡眠的時間也會算進去
    const start = Date.now();
    const update = () => setElapsedMs(Date.now() - start);
    update();
    const timer = setInterval(update, interval);
    return () => clearInterval(timer);
  }, [since, interval]);

  return elapsedMs;
}
