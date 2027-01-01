import type { RefObject } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { EclipseMapView } from "@/lib/eclipse-map/eclipse-map.server";
import { GLOBE_RADIUS } from "@/lib/eclipse-map/globe-projection";

import type { MapRenderer } from "./live-map/map-renderer";

// 畫布比地圖每邊多出的寬度（像素），和 EclipseGlobe 的 -inset-[16px] 相同；不隨字級放大
const MARGIN = 16;

/** 特效開啟時，在地圖底下畫從太空看到的地球與月影；minute 是食甚前後的分鐘數，area 是地圖的範圍 */
export function useLiveMap(
  stageRef: RefObject<HTMLElement | null>,
  {
    map: { center, elements },
    minute,
    area,
    isPlaying,
  }: {
    map: EclipseMapView;
    minute: number;
    area: { x: number; y: number; size: number };
    isPlaying: boolean;
  },
) {
  return useLiveCanvas(stageRef, {
    className: "size-full animate-in fade-in duration-700",
    async create(canvas, isForced) {
      const { createMapRenderer } = await import("./live-map/map-renderer");
      return createMapRenderer(canvas, elements, isForced);
    },
    isBusy: () => isPlaying,
    draw(renderer: MapRenderer) {
      const width = stageRef.current!.clientWidth;
      // 一個像素是多少地球半徑
      const unit = area.size / GLOBE_RADIUS / (width - 2 * MARGIN);
      renderer.draw({
        center,
        hours: minute / 60,
        frame: {
          x: area.x / GLOBE_RADIUS - MARGIN * unit,
          y: -(area.y + area.size) / GLOBE_RADIUS - MARGIN * unit,
          size: width * unit,
        },
      });
    },
  });
}
