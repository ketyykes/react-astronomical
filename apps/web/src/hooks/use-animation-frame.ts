import { useEffect, useEffectEvent } from "react";

// 分頁切到背景再回來時，避免一次跳過一大段
const MAX_ELAPSED = 100;

/** 播放期間每個畫面更新時呼叫 onElapsed，傳入距離上一次的毫秒數 */
export function useAnimationFrame(isPlaying: boolean, onElapsed: (elapsed: number) => void) {
  const handleElapsed = useEffectEvent(onElapsed);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    let previous: number | null = null;
    let request = requestAnimationFrame(function tick(now) {
      const elapsed = previous === null ? 0 : Math.min(now - previous, MAX_ELAPSED);
      previous = now;
      handleElapsed(elapsed);
      request = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(request);
  }, [isPlaying]);
}
