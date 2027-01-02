import { type RefObject, useRef } from "react";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";

import { BRIGHTEST, DARKEST } from "./city-scene";
import type { CitySkyRenderer } from "./city-sky-renderer";

// 播放時每秒多看到幾等星；由市區到深山約 10 秒
const RATE = 0.3;

/** 特效開啟時，在 stageRef 畫不同光害下的同一片天空；value 是最暗看得到幾等星 */
export function useLiveCitySky(stageRef: RefObject<HTMLElement | null>) {
  const { advance, value, isMoving, ...playback } = usePlayback({
    start: BRIGHTEST,
    end: DARKEST,
    opening: BRIGHTEST,
    openingEnd: DARKEST,
    getRate: () => RATE,
  });
  const drawnRef = useRef<number | null>(null);

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createCitySkyRenderer } = await import("./city-sky-renderer");
      return createCitySkyRenderer(canvas, isForced);
    },
    isBusy: () => isMoving || drawnRef.current !== value,
    draw(renderer: CitySkyRenderer) {
      drawnRef.current = value;
      renderer.draw(value);
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時仍要前進
  useAnimationFrame(isLive && isMoving, (elapsed) => {
    const box = stageRef.current?.getBoundingClientRect();
    // 捲到看得到一半才開始播放，捲過頭時停下來等
    if (box && box.bottom > 0 && box.top + box.height / 2 < window.innerHeight) advance(elapsed);
  });

  return { ...playback, isLive, isUnavailable, faintest: value };
}
