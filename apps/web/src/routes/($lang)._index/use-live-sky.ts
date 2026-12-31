import { type RefObject, useEffect, useEffectEvent, useRef, useState } from "react";

import { hasChosenEffects, reportSlowEffects, useEffects } from "@/hooks/use-effects";
import type { SkyFrame } from "@/lib/astronomy/sky-frame";
import { easeProgress, getFastForwardEnd } from "@/lib/live-sky/fast-forward";
import type { LiveSkyRenderer } from "@/lib/live-sky/sky-renderer";

// 星圖靜止時只有閃爍與雲，每秒 30 格就夠，較省電
const IDLE_INTERVAL = 1000 / 30;
const REVEAL_MS = 2500;
// 整夜快轉的長度；離天亮較近時等比例縮短
const FULL_NIGHT = 12 * 3_600_000;
const FULL_NIGHT_MS = 14_000;
const MIN_PLAY_MS = 5000;
// 連續這麼多格的中位數超過上限，就是跑不動；剛開始繪製的幾格不算
const SAMPLE_COUNT = 24;
const WARM_UP_COUNT = 6;
const MAX_FRAME_MS = 70;
// 超過這個時間是分頁切走再回來，不列入
const MAX_GAP = 1000;

export type LiveSkyPhase = "still" | "playing" | "ended";

/** 頁面的內容都載入之後，等瀏覽器有空再開始 */
function whenIdle(signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const wait = () => {
      if ("requestIdleCallback" in window) requestIdleCallback(() => resolve(), { timeout: 2000 });
      else setTimeout(resolve, 200);
    };
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true, signal });
  });
}

/**
 * 特效開啟時，在 stageRef 裡畫即時的星空；裝置跑不動時先降低解析度，仍然太慢就改用靜態畫面。
 * 快轉期間每一格以當時的時刻（毫秒）呼叫 onTime，不經過 React 的狀態
 */
export function useLiveSky(
  stageRef: RefObject<HTMLElement | null>,
  { frame, cloud, onTime }: { frame: SkyFrame; cloud: number; onTime: (time: number) => void },
) {
  const effects = useEffects();
  const isOn = effects === "on";
  const [isLive, setIsLive] = useState(false);
  // 開始之後才發現畫不出來、跑不動或資料下載失敗
  const [isUnavailable, setIsUnavailable] = useState(false);
  const [phase, setPhase] = useState<LiveSkyPhase>("still");
  const playedRef = useRef(0);
  const end = getFastForwardEnd(frame);
  const handleTime = useEffectEvent(onTime);

  // 換城市或特效關閉時，回到星圖的時刻
  const [playedFrame, setPlayedFrame] = useState(frame);
  if (playedFrame !== frame || (!isLive && phase !== "still")) {
    setPlayedFrame(frame);
    setPhase("still");
  }

  const draw = useEffectEvent((renderer: LiveSkyRenderer, clock: number, elapsed: number) => {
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
  });
  const isPlaying = useEffectEvent(() => phase === "playing");

  useEffect(() => {
    if (!isOn) return;
    const stage = stageRef.current!;
    const controller = new AbortController();
    const { signal } = controller;
    // 釋放過的環境無法在同一個 canvas 重建，因此每次都建立新的
    const canvas = document.createElement("canvas");
    canvas.className =
      "absolute inset-0 size-full rounded-full animate-in fade-in duration-1000 print:hidden";
    let renderer: LiveSkyRenderer | null = null;
    let request = 0;
    let isVisible = true;
    let isLowered = false;
    let clock = 0;

    function run() {
      cancelAnimationFrame(request);
      if (!renderer || !isVisible) return;
      let previous: number | null = null;
      let samples: number[] = [];

      const checkSpeed = (gap: number) => {
        if (gap > MAX_GAP) return;
        samples.push(gap);
        if (samples.length < WARM_UP_COUNT + SAMPLE_COUNT) return;
        const sorted = samples.slice(WARM_UP_COUNT).sort((a, b) => a - b);
        samples = [];
        if (sorted[SAMPLE_COUNT / 2] <= MAX_FRAME_MS) return;
        if (isLowered || window.devicePixelRatio <= 1) {
          setIsUnavailable(true);
          reportSlowEffects();
          return;
        }
        renderer!.setMaxPixelRatio(1);
        isLowered = true;
      };

      request = requestAnimationFrame(function tick(now) {
        request = requestAnimationFrame(tick);
        const gap = previous === null ? 0 : now - previous;
        // 留一點餘裕，60 Hz 的螢幕才會剛好每兩格畫一次
        if (previous !== null && !isPlaying() && gap < IDLE_INTERVAL - 4) return;
        const elapsed = Math.min(gap, MAX_GAP);
        previous = now;
        clock += elapsed / 1000;
        draw(renderer!, clock, elapsed);
        checkSpeed(gap);
      });
    }

    async function start() {
      setIsUnavailable(false);
      try {
        await whenIdle(signal);
        if (signal.aborted) return;
        const { createSkyRenderer, loadSkyAssets } = await import("@/lib/live-sky/sky-renderer");
        const assets = await loadSkyAssets();
        if (signal.aborted) return;
        const created = await createSkyRenderer(canvas, assets, hasChosenEffects());
        if (signal.aborted) {
          created?.destroy();
          return;
        }
        renderer = created;
      } catch {
        // 資料下載失敗時維持靜態畫面
        if (!signal.aborted) setIsUnavailable(true);
        return;
      }
      if (!renderer) {
        reportSlowEffects();
        setIsUnavailable(true);
        return;
      }
      stage.append(canvas);
      setIsLive(true);
      run();
    }

    // 顯示卡重設等情況會失去環境，先換回靜態畫面，恢復後重新建立
    canvas.addEventListener(
      "webglcontextlost",
      (event) => {
        event.preventDefault();
        cancelAnimationFrame(request);
        renderer = null;
        canvas.remove();
        setIsLive(false);
      },
      { signal },
    );
    canvas.addEventListener("webglcontextrestored", start, { signal });
    void start();

    // 看不到井口時不繪製
    const observer = new IntersectionObserver((entries) => {
      isVisible = entries.at(-1)!.isIntersecting;
      run();
    });
    observer.observe(stage);

    return () => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(request);
      canvas.remove();
      renderer?.destroy();
      setIsLive(false);
    };
  }, [isOn, stageRef]);

  function play() {
    playedRef.current = 0;
    setPhase("playing");
  }

  return {
    isLive,
    isUnavailable: isUnavailable && effects !== "off",
    phase,
    canPlay: end !== null,
    play,
    stop: () => setPhase("still"),
  };
}
