import { type RefObject, useEffectEvent, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { SkyFrame } from "@/lib/astronomy/sky-frame";
import { easeProgress, getFastForwardEnd } from "@/lib/live-sky/fast-forward";
import type { LiveSkyRenderer } from "@/lib/live-sky/sky-renderer";

const REVEAL_MS = 2500;
// 整夜快轉的長度；離天亮較近時等比例縮短
const FULL_NIGHT = 12 * 3_600_000;
const FULL_NIGHT_MS = 14_000;
const MIN_PLAY_MS = 5000;

export type LiveSkyPhase = "still" | "playing" | "ended";

async function createLiveSky(canvas: HTMLCanvasElement, isForced: boolean) {
  const [{ createSkyRenderer }, { loadSkyAssets }] = await Promise.all([
    import("@/lib/live-sky/sky-renderer"),
    import("@/lib/live-sky/sky-assets"),
  ]);
  return createSkyRenderer(canvas, await loadSkyAssets(), isForced);
}

/**
 * 特效開啟時，在 stageRef 裡畫即時的星空。
 * 快轉期間每一格以當時的時刻（毫秒）呼叫 onTime，不經過 React 的狀態
 */
export function useLiveSky(
  stageRef: RefObject<HTMLElement | null>,
  { frame, cloud, onTime }: { frame: SkyFrame; cloud: number; onTime: (time: number) => void },
) {
  const [phase, setPhase] = useState<LiveSkyPhase>("still");
  const playedRef = useRef(0);
  const end = getFastForwardEnd(frame);
  const handleTime = useEffectEvent(onTime);

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className:
      "absolute inset-0 size-full rounded-full animate-in fade-in duration-1000 print:hidden",
    create: createLiveSky,
    isBusy: () => phase === "playing",
    draw(renderer: LiveSkyRenderer, clock, elapsed) {
      const isFastForward = phase !== "still" && end !== null;
      let time = frame.start;
      if (isFastForward) {
        const length = end - frame.start;
        const duration = Math.max(MIN_PLAY_MS, (length / FULL_NIGHT) * FULL_NIGHT_MS);
        playedRef.current = Math.min(1, playedRef.current + elapsed / duration);
        time += length * easeProgress(playedRef.current);
        if (phase === "playing") {
          handleTime(time);
          if (playedRef.current === 1) setPhase("ended");
        }
      }
      const reveal = Math.min(1, (clock * 1000) / REVEAL_MS);
      renderer.draw({ frame, time, clock, cloud, reveal, isFastForward });
    },
  });

  // 換城市或特效關閉時，回到星圖的時刻
  const [playedFrame, setPlayedFrame] = useState(frame);
  if (playedFrame !== frame || (!isLive && phase !== "still")) {
    setPlayedFrame(frame);
    setPhase("still");
  }

  function play() {
    playedRef.current = 0;
    setPhase("playing");
  }

  return {
    isLive,
    isUnavailable,
    phase,
    canPlay: end !== null,
    play,
    stop: () => setPhase("still"),
  };
}
