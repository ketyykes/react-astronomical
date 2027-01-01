import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { AuroraPlace } from "@/lib/aurora/places";
import { getDirectionKey } from "@/lib/direction";
import { turnHead, type ViewDirection } from "@/lib/live-sky/view-direction";

import type { AuroraRenderer } from "./live-aurora/aurora-renderer";
import { getAuroraBand, getStartView } from "./live-aurora/aurora-scene";

// 拉動 Kp 時，極光帶大約花多久移到新的位置
const SETTLE_MS = 350;

/** 特效開啟時，在 stageRef 畫從所選地點看到的天空，正前方對齊 viewRef 的中心 */
export function useLiveAurora(
  stageRef: RefObject<HTMLElement | null>,
  viewRef: RefObject<HTMLElement | null>,
  { place, kp, time }: { place: AuroraPlace; kp: number; time: number },
) {
  const [view, setView] = useState<ViewDirection>(() => getStartView(place.latitude));
  const shownKpRef = useRef(kp);
  const turnedRef = useRef(false);

  // 換地點時重新面向極點
  const [shownPlace, setShownPlace] = useState(place.id);
  if (shownPlace !== place.id) {
    setShownPlace(place.id);
    setView(getStartView(place.latitude));
  }

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createAuroraRenderer } = await import("./live-aurora/aurora-renderer");
      return createAuroraRenderer(canvas, isForced);
    },
    isBusy: () => turnedRef.current || shownKpRef.current !== kp,
    draw(renderer: AuroraRenderer, clock, elapsed) {
      turnedRef.current = false;
      const gap = kp - shownKpRef.current;
      const step = gap * (1 - Math.exp(-elapsed / SETTLE_MS));
      shownKpRef.current = Math.abs(gap) < 0.01 ? kp : shownKpRef.current + step;

      const stage = stageRef.current!.getBoundingClientRect();
      const box = viewRef.current!.getBoundingClientRect();
      renderer.draw({
        place,
        time,
        clock,
        view,
        band: getAuroraBand(place, shownKpRef.current),
        center: {
          x: box.left + box.width / 2 - stage.left,
          y: box.top + box.height / 2 - stage.top,
        },
        height: box.height,
      });
    },
  });

  return {
    isLive,
    isUnavailable,
    direction: getDirectionKey(view.azimuth),
    turn(yaw: number, pitch: number) {
      turnedRef.current = true;
      setView((current) => turnHead(current, yaw, pitch));
    },
  };
}
