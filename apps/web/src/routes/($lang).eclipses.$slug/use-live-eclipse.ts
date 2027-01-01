import { type RefObject, useRef } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { EclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";

import type { EclipseRenderer } from "./live-eclipse/eclipse-renderer";
import { getMoment } from "./simulation-moment";

// 換時刻時，畫面追上目前時刻的快慢（毫秒）
const FOLLOW_TIME = 90;

/** 特效開啟時，在 stageRef 裡即時繪製目前時刻的日食或月食；halfView 是畫面較短那一邊的一半 */
export function useLiveEclipse(
  stageRef: RefObject<HTMLElement | null>,
  {
    simulation,
    position,
    isPlaying,
    halfView,
  }: {
    simulation: EclipseSimulation;
    position: number;
    isPlaying: boolean;
    halfView: number;
  },
) {
  const shownRef = useRef(position);

  return useLiveCanvas<EclipseRenderer>(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-700",
    create: async (canvas, isForced) => {
      const { createEclipseRenderer } = await import("./live-eclipse/eclipse-renderer");
      shownRef.current = position;
      return createEclipseRenderer(canvas, isForced, simulation, halfView);
    },
    draw: (renderer, _clock, elapsed) => {
      const rest = position - shownRef.current;
      // 播放時已經是連續的；拖曳與點選時很快地移過去，不要跳一下
      if (isPlaying || Math.abs(rest) < 0.002) {
        shownRef.current = position;
      } else {
        shownRef.current += rest * (1 - Math.exp(-elapsed / FOLLOW_TIME));
      }
      renderer.draw(getMoment(simulation, shownRef.current));
    },
    isBusy: () => isPlaying || shownRef.current !== position,
  });
}
