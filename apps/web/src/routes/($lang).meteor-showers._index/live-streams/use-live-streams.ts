import { type RefObject, useRef, useState } from "react";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";
import { addTurn, NO_TURN } from "@/lib/webgl/globe-view";

import type { StreamRenderer } from "./stream-renderer";
import { getFront, type ViewMode } from "./stream-scene";
import {
  getActivity,
  getNearest,
  getOpening,
  getPlayRate,
  getRange,
  type StreamPeak,
} from "./stream-times";

const DEGREE = Math.PI / 180;

/** 特效開啟時，在 stageRef 畫地球一年穿過的塵埃帶；第一次看到時自動播放一段 */
export function useLiveStreams(stageRef: RefObject<HTMLElement | null>, peaks: StreamPeak[]) {
  const { start, end } = getRange(peaks);
  const opening = getOpening(peaks);
  const {
    advance,
    value: time,
    isMoving,
    isPlaying,
    ...playback
  } = usePlayback({
    start,
    end,
    opening: opening.start,
    openingEnd: opening.end,
    getRate: (now) => getPlayRate(peaks, now),
  });
  const [view, setView] = useState({ mode: "far" as ViewMode, turn: NO_TURN });
  // 從地球旁邊看時，塵埃飛了幾秒，以及是不是正在飛
  const [flow, setFlow] = useState({ seconds: 0, isOn: true });
  const drawnRef = useRef<unknown>(null);
  const isNear = view.mode === "earth";
  const isFlowing = isNear && flow.isOn;

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createStreamRenderer } = await import("./stream-renderer");
      return createStreamRenderer(canvas, isForced);
    },
    isBusy: () => isMoving || isFlowing || drawnRef.current !== view,
    draw(renderer: StreamRenderer) {
      drawnRef.current = view;
      const { stream } = getNearest(peaks, time);
      const activity = getActivity(peaks, time);
      renderer.draw({ ...view, time, stream, activity, flowed: flow.seconds });
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時時間仍要前進
  useAnimationFrame(isLive && (isMoving || isFlowing), (elapsed) => {
    const box = stageRef.current?.getBoundingClientRect();
    // 捲到看得到一半才開始播放
    if (!box || box.bottom <= 0 || box.top + box.height / 2 >= window.innerHeight) return;
    if (isMoving) advance(elapsed);
    if (isFlowing) {
      setFlow((current) => ({ ...current, seconds: current.seconds + elapsed / 1000 }));
    }
  });

  return {
    isLive,
    isUnavailable,
    time,
    start,
    end,
    mode: view.mode,
    turn: view.turn,
    isPlaying: isNear ? flow.isOn : isPlaying,
    /** 從遠處看時播放一年；在地球旁邊時讓塵埃停下或繼續飛 */
    togglePlay() {
      if (isNear) setFlow((current) => ({ ...current, isOn: !current.isOn }));
      else playback.togglePlay();
    },
    /** 在地球旁邊時直接換過去，從遠處看時慢慢移過去 */
    goTo(peak: StreamPeak) {
      if (isNear) playback.moveTo(peak.time);
      else playback.jumpTo(peak.time);
    },
    /** 拖曳日期要看得到地球繞太陽，所以回到遠處 */
    moveTo(next: number) {
      playback.moveTo(next);
      if (isNear) setView({ mode: "far", turn: NO_TURN });
    },
    /** 換視角時回到原本的方向；到地球旁邊時，日期移到最近的一場 */
    changeMode(mode: ViewMode) {
      setView({ mode, turn: NO_TURN });
      if (mode === view.mode) return;
      playback.moveTo(mode === "earth" ? getNearest(peaks, time).time : time);
      setFlow((current) => ({ ...current, isOn: true }));
    },
    turnBy(yaw: number, pitch: number) {
      const by = { latitude: pitch / DEGREE, longitude: yaw / DEGREE };
      setView(({ mode, turn }) => ({
        mode,
        turn: addTurn(mode === "far" ? getFront(time) : NO_TURN, turn, by),
      }));
    },
  };
}
