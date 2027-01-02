import { type RefObject, useRef, useState } from "react";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";
import { addTurn, NO_TURN } from "@/lib/webgl/globe-view";

import type { FlightRenderer } from "./flight-renderer";
import { EVENT_TIMES, getFront, getPlayRate, START_TIME, type ViewMode } from "./flight-scene";

const DAY = 86_400_000;
const DEGREE = Math.PI / 180;

/** 特效開啟時，在 stageRef 畫探測器從 1977 年飛到 end 的經過；第一次看到時，由靜態圖的 1990 年開始播放 */
export function useLiveFlight(stageRef: RefObject<HTMLElement | null>, end: number) {
  const {
    advance,
    value: time,
    isMoving,
    ...playback
  } = usePlayback({
    start: START_TIME,
    end,
    opening: EVENT_TIMES.portrait,
    openingEnd: end,
    getRate: (now) => getPlayRate(now) * DAY,
  });
  const [view, setView] = useState({ mode: "beside" as ViewMode, turn: NO_TURN });
  const drawnRef = useRef<unknown>(null);

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createFlightRenderer } = await import("./flight-renderer");
      return createFlightRenderer(canvas, isForced, end);
    },
    isBusy: () => isMoving || drawnRef.current !== view,
    draw(renderer: FlightRenderer) {
      drawnRef.current = view;
      renderer.draw({ ...view, time });
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時時間仍要前進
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
    /** 換視角時回到原本的方向 */
    changeMode(mode: ViewMode) {
      setView({ mode, turn: NO_TURN });
    },
    turnBy(yaw: number, pitch: number) {
      const { clientWidth, clientHeight } = stageRef.current!;
      const aspect = clientWidth / clientHeight;
      const by = { latitude: pitch / DEGREE, longitude: yaw / DEGREE };
      setView(({ mode, turn }) => ({
        mode,
        turn: addTurn(getFront(mode, time, aspect), turn, by),
      }));
    },
  };
}
