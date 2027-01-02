import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";

import { RideControls } from "./ride-controls";
import { CLIPS, END, START } from "./ride-flight";
import type { RideRenderer } from "./ride-renderer";
import { getRate } from "./ride-scene";

// 第一次看到時由倒數自動播到離開發射台，其餘由訪客播放
const OPENING = -5;
const OPENING_END = 30;

export interface LiveRideProps {
  controlsRef: RefObject<HTMLElement | null>;
}

/** 蓋在靜態圖上的發射過程；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveRide({ controlsRef }: LiveRideProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  // 火焰跳動了幾秒；暫停時火焰也停住
  const burnedRef = useRef(0);
  const playback = usePlayback({
    start: START,
    end: END,
    opening: OPENING,
    openingEnd: OPENING_END,
    getRate,
  });

  const live = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createRideRenderer } = await import("./ride-renderer");
      return createRideRenderer(canvas, isForced);
    },
    isBusy: () => playback.isMoving,
    draw(renderer: RideRenderer, _clock, elapsed) {
      if (playback.isMoving && isInView()) {
        playback.advance(elapsed);
        burnedRef.current += elapsed / 1000;
      }
      renderer.draw({ time: playback.value, burned: burnedRef.current });
    },
  });

  /** 等捲到一半才開始播放，才看得到起飛；捲過頭也停下 */
  function isInView() {
    const { top, bottom, height } = stageRef.current!.getBoundingClientRect();
    return bottom > 0 && top + height / 2 < window.innerHeight;
  }

  /** 控制項在畫面下方，舞台完全捲出去時先捲回來 */
  function showStage() {
    if (stageRef.current!.getBoundingClientRect().bottom > 0) return;
    stageRef.current!.scrollIntoView({ block: "nearest" });
  }

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(live.isUnavailable && !live.isLive) || undefined}
        className="absolute inset-0"
      />
      {live.isLive &&
        createPortal(
          <RideControls
            time={Math.round(playback.value)}
            isPlaying={playback.isPlaying}
            onPlay={() => {
              showStage();
              playback.togglePlay();
            }}
            onTime={playback.moveTo}
            onStage={(stage) => {
              showStage();
              playback.jumpTo(...CLIPS[stage]);
            }}
          />,
          controlsRef.current!,
        )}
    </>
  );
}
