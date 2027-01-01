import type { RefObject } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";

import type { MeteorHour } from "./live-meteors/meteor-hour";
import type { MeteorRenderer } from "./live-meteors/meteor-renderer";

/** 特效開啟時，在 stageRef 播放一小時的流星 */
export function useLiveMeteors(stageRef: RefObject<HTMLElement | null>, hour: MeteorHour) {
  return useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full mix-blend-screen animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createMeteorRenderer } = await import("./live-meteors/meteor-renderer");
      return createMeteorRenderer(canvas, isForced);
    },
    // 流星很快，一直用最高的更新率
    isBusy: () => true,
    draw(renderer: MeteorRenderer, clock) {
      renderer.draw(hour, clock);
    },
  });
}
