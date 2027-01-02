import { type RefObject, useRef, useState } from "react";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";
import { addTurn, NO_TURN } from "@/lib/webgl/globe-view";

import type { FlybyRenderer } from "./flyby-renderer";
import { CLOSEST_TIME, getFront, getPlayRate, SPAN_MINUTES, type ViewMode } from "./flyby-scene";

const MINUTE = 60_000;
const DEGREE = Math.PI / 180;
/** 一開始的時刻，和靜態圖相同；第一次看到時由這裡播到最接近之後 */
const OPENING_MINUTES = -45;
const FIRST_PLAY_END = 120;

// 以離最接近的時刻幾分鐘表示
const toTime = (minutes: number) => CLOSEST_TIME + minutes * MINUTE;

/** 特效開啟時，在 stageRef 畫阿波菲斯掠過地球 */
export function useLiveFlyby(stageRef: RefObject<HTMLElement | null>) {
  const { advance, value, isMoving, ...playback } = usePlayback({
    start: -SPAN_MINUTES,
    end: SPAN_MINUTES,
    opening: OPENING_MINUTES,
    openingEnd: FIRST_PLAY_END,
    getRate: (minutes) => getPlayRate(toTime(minutes)),
  });
  const time = toTime(value);
  const [view, setView] = useState({ mode: "ride" as ViewMode, turn: NO_TURN });
  const drawnRef = useRef<unknown>(null);

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createFlybyRenderer } = await import("./flyby-renderer");
      return createFlybyRenderer(canvas, isForced);
    },
    isBusy: () => isMoving || drawnRef.current !== view,
    draw(renderer: FlybyRenderer) {
      drawnRef.current = view;
      renderer.draw({ ...view, time });
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時時刻仍要前進
  useAnimationFrame(isLive && isMoving, (elapsed) => {
    const box = stageRef.current?.getBoundingClientRect();
    // 捲到看得到一半才開始播放
    if (box && box.top + box.height / 2 < window.innerHeight) advance(elapsed);
  });

  return {
    ...playback,
    ...view,
    isLive,
    isUnavailable,
    time,
    minutes: value,
    /** 換視角時回到原本的方向 */
    changeMode(mode: ViewMode) {
      setView({ mode, turn: NO_TURN });
    },
    turnBy(yaw: number, pitch: number) {
      const by = { latitude: pitch / DEGREE, longitude: yaw / DEGREE };
      setView(({ mode, turn }) => ({
        mode,
        turn: addTurn(getFront(mode, time), turn, by),
      }));
    },
  };
}
