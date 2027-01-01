import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";

import type { DepthRenderer, DepthTexts } from "./depth/depth-canvas";
import { type DepthFigure, EARTH_VIEW, type Orbit, SIDE_VIEW } from "./depth/depth-scene";

// 先停在從地球看的樣子，再轉到側面
const START_SECONDS = 1;
const TURN_MS = 2600;
const MAX_PITCH = 1.4;

const ease = (value: number) => value * value * (3 - 2 * value);

/** 特效開啟時，在 stageRef 裡畫可以繞著看的星座 */
export function useLiveDepth(
  stageRef: RefObject<HTMLElement | null>,
  { figure, texts }: { figure: DepthFigure; texts: DepthTexts },
) {
  // 停在哪一邊；自己轉過之後兩邊都不是
  const [side, setSide] = useState<"earth" | "side" | null>("earth");
  const orbitRef = useRef<Orbit>(EARTH_VIEW);
  const turnRef = useRef<{ from: Orbit; to: Orbit; progress: number } | null>(null);
  const hasStartedRef = useRef(false);

  function turnTo(next: "earth" | "side") {
    hasStartedRef.current = true;
    const to = next === "earth" ? EARTH_VIEW : SIDE_VIEW;
    const { yaw, pitch } = orbitRef.current;
    // 走比較近的那一邊
    const from = { yaw: yaw - 2 * Math.PI * Math.round((yaw - to.yaw) / (2 * Math.PI)), pitch };
    turnRef.current = { from, to, progress: 0 };
    setSide(next);
  }

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "size-full animate-in fade-in duration-700",
    async create(canvas) {
      const { createDepthRenderer } = await import("./depth/depth-canvas");
      orbitRef.current = EARTH_VIEW;
      turnRef.current = null;
      hasStartedRef.current = false;
      setSide("earth");
      return createDepthRenderer(canvas);
    },
    isBusy: () => turnRef.current !== null,
    draw(renderer: DepthRenderer, clock, elapsed) {
      if (!hasStartedRef.current && clock > START_SECONDS && isCentered(stageRef.current!)) {
        turnTo("side");
      }
      const { current: turn } = turnRef;
      if (turn) {
        turn.progress = Math.min(1, turn.progress + elapsed / TURN_MS);
        const ratio = ease(turn.progress);
        orbitRef.current = {
          yaw: turn.from.yaw + (turn.to.yaw - turn.from.yaw) * ratio,
          pitch: turn.from.pitch + (turn.to.pitch - turn.from.pitch) * ratio,
        };
        if (turn.progress === 1) turnRef.current = null;
      }
      renderer.draw(figure, orbitRef.current, texts);
    },
  });

  return {
    isLive,
    isUnavailable,
    side,
    turnTo,
    turn(yaw: number, pitch: number) {
      const { current } = orbitRef;
      hasStartedRef.current = true;
      turnRef.current = null;
      orbitRef.current = {
        // 轉過一圈後從頭算，回來時才不會多轉好幾圈
        yaw: Math.atan2(Math.sin(current.yaw + yaw), Math.cos(current.yaw + yaw)),
        pitch: Math.min(MAX_PITCH, Math.max(-MAX_PITCH, current.pitch + pitch)),
      };
      if (side !== null) setSide(null);
    },
  };
}

/** 圖的中間已經在畫面上，轉動時才看得到 */
function isCentered(element: HTMLElement): boolean {
  const { top, height } = element.getBoundingClientRect();
  const middle = top + height / 2;
  return middle > 0 && middle < window.innerHeight;
}
