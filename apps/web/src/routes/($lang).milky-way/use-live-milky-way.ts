import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { turnHead } from "@/lib/live-sky/view-direction";
import type { GeoPoint } from "@/lib/webgl/globe-view";

import type { MilkyWayRenderer } from "./live-milky-way/milky-way-renderer";
import { getStartView, MAX_ALTITUDE, type ShownSky } from "./live-milky-way/milky-way-scene";

/** 特效開啟時，在 stageRef 畫從 place 看到的銀河 */
export function useLiveMilkyWay(
  stageRef: RefObject<HTMLElement | null>,
  place: GeoPoint,
  shown: ShownSky,
) {
  const [view, setView] = useState(() => getStartView(shown, place.latitude));
  const turnedRef = useRef(false);

  // 換地點或換一晚時重新朝銀河中心看
  const key = [shown.time, place.latitude, place.longitude].join();
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) {
    setShownKey(key);
    setView(getStartView(shown, place.latitude));
  }

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createMilkyWayRenderer } = await import("./live-milky-way/milky-way-renderer");
      return createMilkyWayRenderer(canvas, isForced);
    },
    isBusy: () => turnedRef.current,
    draw(renderer: MilkyWayRenderer) {
      turnedRef.current = false;
      renderer.draw(view, place, shown.time);
    },
  });

  return {
    isLive,
    isUnavailable,
    view,
    turn(yaw: number, pitch: number) {
      turnedRef.current = true;
      setView((current) => turnHead(current, yaw, pitch, MAX_ALTITUDE));
    },
  };
}
