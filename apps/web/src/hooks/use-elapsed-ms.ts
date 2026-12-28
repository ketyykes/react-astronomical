import { useEffect, useState } from "react";

import { createElapsedTimer } from "@/lib/server-clock";

/**
 * 伺服器產生資料的時刻 since 之後經過的毫秒數，預設每秒更新；since 改變時重新起算。
 * 看不到頁面時不更新，回來時立刻補上這段時間。
 */
export function useElapsedMs(since: Date, interval = 1000): number {
  // 首次渲染與伺服器一致
  const [elapsed, setElapsed] = useState({ since, ms: 0 });

  useEffect(() => {
    // 分頁隱藏或裝置睡眠的時間也會算進去
    const getElapsed = createElapsedTimer(since);
    const update = () => setElapsed({ since, ms: getElapsed() });

    let timer: ReturnType<typeof setInterval> | undefined;
    const handleVisibilityChange = () => {
      clearInterval(timer);
      if (!document.hidden) {
        update();
        timer = setInterval(update, interval);
      }
    };
    handleVisibilityChange();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [since, interval]);

  // 載入時刻剛改變時，上一輪累積的時間不能加到新的時刻上
  return elapsed.since === since ? elapsed.ms : 0;
}
