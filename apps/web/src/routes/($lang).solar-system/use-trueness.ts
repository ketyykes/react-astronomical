import { useEffect, useState } from "react";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { hasEffects } from "@/hooks/use-effects";

// 切換距離比例的時間
const SCALE_DURATION = 700;

/** 0 是壓縮距離，1 是真實距離；特效關閉時直接切換 */
export function useTrueness(isTrueScale: boolean): number {
  const target = isTrueScale ? 1 : 0;
  const [progress, setProgress] = useState<number>(target);

  useEffect(() => {
    if (!hasEffects()) {
      setProgress(target);
    }
  }, [target]);

  useAnimationFrame(progress !== target, (elapsed) => {
    const step = elapsed / SCALE_DURATION;
    setProgress((value) =>
      target > value ? Math.min(target, value + step) : Math.max(target, value - step),
    );
  });

  // 起步與停止時放慢
  return progress * progress * (3 - 2 * progress);
}
