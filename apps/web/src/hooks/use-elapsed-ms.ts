import { useEffect, useState } from "react";

/**
 * 畫面載入後經過的毫秒數，預設每秒更新；since 是伺服器的載入時刻，改變時重新起算。
 * 看不到頁面時不更新，回來時立刻補上這段時間。
 */
export function useElapsedMs(since: Date, interval = 1000): number {
  // 首次渲染與伺服器一致
  const [elapsed, setElapsed] = useState({ since, ms: 0 });

  useEffect(() => {
    // 只取裝置時鐘的差值，時鐘不準也不影響；分頁隱藏或裝置睡眠的時間也會算進去
    const start = Date.now();
    const update = () => setElapsed({ since, ms: Date.now() - start });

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
