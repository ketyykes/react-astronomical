import { useEffect, useEffectEvent } from "react";

const FIRST_RETRY_MS = 10_000;
const MAX_RETRY_MS = 60_000;

/** 軌跡快用完時重新取得；還沒換成新的軌跡就再試，間隔逐次加倍 */
export function useTrackReload(isEnding: boolean, onReload: () => Promise<void>) {
  const reload = useEffectEvent(onReload);

  useEffect(() => {
    if (!isEnding) return;

    let isActive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let delay = FIRST_RETRY_MS;
    const attempt = async () => {
      // 看不到頁面時不必取得，留待下一次
      if (!document.hidden) {
        await reload();
      }
      if (isActive) {
        timer = setTimeout(attempt, delay);
        delay = Math.min(delay * 2, MAX_RETRY_MS);
      }
    };
    void attempt();

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [isEnding]);
}
