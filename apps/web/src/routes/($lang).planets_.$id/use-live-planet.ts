import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { TelescopePlanet } from "@/lib/astronomy/telescope-view.server";
import { getPlanetAxes } from "@/lib/webgl/planet-axes";

import type { PlanetRenderer } from "./live-planet/planet-renderer";
import { getSunDirection, type Turn, turnVector } from "./live-planet/planet-scene";
import type { Figure } from "./planet-details.server";

/** 天王星與海王星幾乎是單一顏色，維持尋星圖 */
export type LivePlanetId = Exclude<TelescopePlanet, "uranus" | "neptune">;

// 圖的座標裡，畫布的一半寬度；比目鏡的半徑 100 多一點，和 SVG 的範圍相同
export const HALF_WIDTH = 102;
// 靠近看時的赤道半徑
const CLOSE_RADIUS = 74;
const ZOOM_MS = 1100;
const RETURN_MS = 700;
// 有雲帶的行星加快自轉（度／秒），看得出在轉
const SPIN_SPEED: Partial<Record<LivePlanetId, number>> = { jupiter: 4, saturn: 4 };
const MAX_PITCH = 1.45;

const ease = (value: number) => value * value * (3 - 2 * value);

/** 特效開啟時，在 stageRef 裡畫立體的行星。radius 是靜態圖上的赤道半徑 */
export function useLivePlanet(
  stageRef: RefObject<HTMLElement | null>,
  { id, figure, radius }: { id: LivePlanetId; figure: Figure; radius: number },
) {
  const [isClose, setIsClose] = useState(false);
  const [isTurned, setIsTurned] = useState(false);
  const turnRef = useRef<Turn>({ yaw: 0, pitch: 0 });
  // 按下「回到從地球看的角度」時的角度，以及走了多少
  const returnRef = useRef<{ from: Turn; progress: number } | null>(null);
  const zoomRef = useRef(0);
  const isMoving = () => returnRef.current !== null || zoomRef.current !== Number(isClose);

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "size-full animate-in fade-in duration-700",
    async create(canvas, isForced) {
      turnRef.current = { yaw: 0, pitch: 0 };
      returnRef.current = null;
      zoomRef.current = 0;
      const { createPlanetRenderer } = await import("./live-planet/planet-renderer");
      return createPlanetRenderer(canvas, id, isForced);
    },
    isBusy: isMoving,
    draw(renderer: PlanetRenderer, clock, elapsed) {
      const step = elapsed / ZOOM_MS;
      zoomRef.current = isClose
        ? Math.min(1, zoomRef.current + step)
        : Math.max(0, zoomRef.current - step);
      const { current: back } = returnRef;
      if (back) {
        back.progress = Math.min(1, back.progress + elapsed / RETURN_MS);
        const rest = 1 - ease(back.progress);
        turnRef.current = { yaw: back.from.yaw * rest, pitch: back.from.pitch * rest };
        if (back.progress === 1) returnRef.current = null;
      }

      const turn = turnRef.current;
      // 行星往東自轉，正對我們的經度因此越來越小
      const longitude = figure.facingLongitude - clock * (SPIN_SPEED[id] ?? 0);
      renderer.draw({
        radius: (radius + (CLOSE_RADIUS - radius) * ease(zoomRef.current)) / HALF_WIDTH,
        axes: getPlanetAxes({ ...figure, longitude }).map((axis) => turnVector(axis, turn)),
        sun: turnVector(getSunDirection(figure), turn),
      });
    },
  });

  const [wasLive, setWasLive] = useState(isLive);
  if (wasLive !== isLive) {
    setWasLive(isLive);
    if (!isLive) {
      setIsClose(false);
      setIsTurned(false);
    }
  }

  function resetTurn() {
    returnRef.current = { from: turnRef.current, progress: 0 };
    setIsTurned(false);
  }

  return {
    isLive,
    isUnavailable,
    isClose,
    isTurned,
    toggleClose() {
      setIsClose(!isClose);
      if (isClose) resetTurn();
    },
    resetTurn,
    turn(yaw: number, pitch: number) {
      const { current } = turnRef;
      returnRef.current = null;
      turnRef.current = {
        // 轉過一圈後從頭算，回來時才不會多轉好幾圈
        yaw: Math.atan2(Math.sin(current.yaw + yaw), Math.cos(current.yaw + yaw)),
        pitch: Math.min(MAX_PITCH, Math.max(-MAX_PITCH, current.pitch + pitch)),
      };
      if (!isTurned) setIsTurned(true);
    },
  };
}
