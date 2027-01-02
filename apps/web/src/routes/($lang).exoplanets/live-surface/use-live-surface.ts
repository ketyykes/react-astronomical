import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { Exoplanet } from "@/lib/exoplanets/exoplanets";
import { type Look } from "@/lib/live-surface/view";

import type { SurfaceRenderer, SurfaceView } from "./surface-renderer";
import { FIRST_LOOK, getStarlight, getSurfaceKind, turnLook } from "./surface-scene";

// 換行星時，恆星的大小與顏色在這段時間內變過去（毫秒）
const CHANGE_DURATION = 1400;
// 沒有溫度的資料時用接近白色的顏色
const WHITE_TEMPERATURE = 6600;

type Scene = Omit<SurfaceView, "look">;

const getScene = (planet: Exoplanet): Scene => ({
  kind: getSurfaceKind(planet),
  starSize: planet.starSize,
  temperature: planet.starTemperature ?? WHITE_TEMPERATURE,
  starlight: getStarlight(planet),
  level: 1,
});

const mix = (from: number, to: number, ratio: number) =>
  Math.exp(Math.log(from) + (Math.log(to) - Math.log(from)) * ratio);

/** 由前一顆行星變到這一顆；地面不同時，中間先變暗再換 */
function blend(from: Scene, to: Scene, ratio: number): Scene {
  const isSame = from.kind === to.kind && (from.starSize === null) === (to.starSize === null);
  const soft = ratio * ratio * (3 - 2 * ratio);
  if (!isSame && ratio < 0.5) return { ...from, level: from.level * (1 - 2 * soft) };
  if (!isSame) return { ...to, level: 2 * soft - 1 };
  return {
    kind: to.kind,
    starSize: to.starSize === null ? null : mix(from.starSize!, to.starSize, soft),
    temperature: mix(from.temperature, to.temperature, soft),
    starlight: mix(from.starlight, to.starlight, soft),
    level: from.level + (1 - from.level) * soft,
  };
}

/** 特效開啟時，在 stageRef 畫站在行星上看到的景色 */
export function useLiveSurface(stageRef: RefObject<HTMLElement | null>, planet: Exoplanet) {
  const [look, setLook] = useState<Look>(FIRST_LOOK);
  const shownRef = useRef<Scene | null>(null);
  const changeRef = useRef<{ id: string; from: Scene; elapsed: number } | null>(null);
  const drawnRef = useRef<Look | null>(null);
  // 景色已經完全變成這一顆
  const [settled, setSettled] = useState<Exoplanet | null>(null);

  const { isLive } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      // 重新建立時只有目前這種地面，不從前一顆變過來
      shownRef.current = null;
      changeRef.current = null;
      const { createSurfaceRenderer } = await import("./surface-renderer");
      return createSurfaceRenderer(canvas, isForced, getSurfaceKind(planet));
    },
    isBusy: () =>
      changeRef.current?.id !== planet.id ||
      changeRef.current.elapsed < CHANGE_DURATION ||
      drawnRef.current !== look,
    draw(renderer: SurfaceRenderer, _clock, elapsed) {
      const scene = getScene(planet);
      // 地面還在計算時，先留在原本的景色
      if (!renderer.isReady(scene.kind)) return false;
      if (changeRef.current?.id !== planet.id) {
        // 第一顆直接出現，不必變化
        changeRef.current = {
          id: planet.id,
          from: shownRef.current ?? scene,
          elapsed: shownRef.current ? 0 : CHANGE_DURATION,
        };
      }
      const change = changeRef.current!;
      change.elapsed = Math.min(CHANGE_DURATION, change.elapsed + elapsed);
      const shown = blend(change.from, scene, change.elapsed / CHANGE_DURATION);
      shownRef.current = shown;
      drawnRef.current = look;
      renderer.draw({ ...shown, look });
      if (change.elapsed === CHANGE_DURATION) setSettled(planet);
    },
  });

  return {
    isLive,
    look,
    settled,
    turnBy: (yaw: number, pitch: number) => setLook((current) => turnLook(current, yaw, pitch)),
  };
}
