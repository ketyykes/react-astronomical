import { type RefObject, useState } from "react";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { IauConstellationId } from "@/lib/astronomy/constellation-ids";

import type { Vector } from "./atlas-figures";
import type { AtlasRenderer } from "./atlas-renderer";
import {
  advanceAtlas,
  type Atlas,
  flyTo,
  getFigureAt,
  getNeighbor,
  startAtlas,
  turnAtlas,
} from "./atlas-scene";

// 停下之後圖還會亮一陣子，這段時間也要用最高的更新率
const SETTLE_SECONDS = 2;
// 靜態圖的星座
const FIRST = "ori";

/** 特效開啟時，在 stageRef 畫可以轉動的星座；第一次看到時依序亮起 highlights 就停 */
export function useLiveAtlas(
  stageRef: RefObject<HTMLElement | null>,
  order: IauConstellationId[],
  highlights: IauConstellationId[],
) {
  const [atlas, setAtlas] = useState<Atlas>(() => startAtlas(FIRST));
  const [play, setPlay] = useState<"opening" | "on" | "off">("opening");
  const opening: IauConstellationId[] = [FIRST, ...highlights.filter((id) => id !== FIRST)];
  const isPlaying = play !== "off";

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createAtlasRenderer } = await import("./atlas-renderer");
      return createAtlasRenderer(canvas, FIRST, isForced);
    },
    isBusy: () => atlas.flight !== null || atlas.rested < SETTLE_SECONDS,
    draw(renderer: AtlasRenderer, _clock, elapsed) {
      renderer.draw(atlas.view, atlas.current, elapsed);
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時選的星座仍要換過去
  useAnimationFrame(
    isLive && (isPlaying || atlas.flight !== null || atlas.rested < SETTLE_SECONDS),
    (elapsed) => {
      const box = stageRef.current?.getBoundingClientRect();
      const isSeen = box && box.bottom > 0 && box.top + box.height / 2 < window.innerHeight;
      // 播放時捲到看得到一半才往下換
      if (isPlaying && !isSeen) return;
      if (play === "opening" && !atlas.flight && atlas.current === opening.at(-1)) {
        setPlay("off");
        return;
      }
      const route = { opening, on: order, off: null }[play];
      setAtlas((current) => advanceAtlas(current, elapsed / 1000, route));
    },
  );

  const pick = (id: IauConstellationId) => {
    setPlay("off");
    setAtlas((current) => flyTo(current, id));
  };

  return {
    isLive,
    isUnavailable,
    view: atlas.view,
    current: atlas.current,
    isPlaying,
    pick,
    /** 點天空的某個方向；reach 是算在連線上的範圍（度） */
    pickAt: (direction: Vector, reach: number) => pick(getFigureAt(direction, reach)),
    step: (step: 1 | -1) => pick(getNeighbor(order, atlas.current, step)),
    togglePlay() {
      setPlay(isPlaying ? "off" : "on");
      // 按下播放就換下一個，不必等
      if (!isPlaying) setAtlas(flyTo(atlas, getNeighbor(order, atlas.current, 1)));
    },
    turnBy(yaw: number, pitch: number) {
      setPlay("off");
      setAtlas((current) => turnAtlas(current, yaw, pitch));
    },
  };
}
