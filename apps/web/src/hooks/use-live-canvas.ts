import { type RefObject, useEffect, useEffectEvent, useState } from "react";

import { hasChosenEffects, reportSlowEffects, useEffects } from "@/hooks/use-effects";

// 畫面大致靜止時每秒 30 格就夠，較省電
const IDLE_INTERVAL = 1000 / 30;
// 連續這麼多格的中位數超過上限，就是跑不動；剛開始繪製的幾格不算
const SAMPLE_COUNT = 24;
const WARM_UP_COUNT = 6;
const MAX_FRAME_MS = 70;
// 分頁切走再回來時，時鐘最多只前進這麼久
const MAX_GAP = 1000;
// 慢到一秒只有一兩格時，不等收集完就判斷（毫秒與最少幾格）；
// 電腦睡眠等造成的長間隔最多只算 MAX_SAMPLE，單獨一格不足以下結論
const MAX_SAMPLE_TIME = 6000;
const MIN_SAMPLE_COUNT = 5;
const MAX_SAMPLE = 1500;

export interface LiveRenderer {
  // 每個 CSS 像素最多畫幾個點
  setMaxPixelRatio: (ratio: number) => void;
  destroy: () => void;
}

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

/** 離畫面不到半個視窗高時才開始，頁面下方的畫面沒捲到就不必下載 */
function whenNear(element: Element, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1)!.isIntersecting) return;
        observer.disconnect();
        resolve();
      },
      { rootMargin: "50% 0px" },
    );
    observer.observe(element);
    signal.addEventListener("abort", () => observer.disconnect(), { once: true });
  });
}

/**
 * 特效開啟時，在 stageRef 裡放一張持續繪製的 canvas；看不見時停止，
 * 裝置跑不動時先降低解析度，仍然太慢就改用底下的靜態畫面
 */
export function useLiveCanvas<Renderer extends LiveRenderer>(
  stageRef: RefObject<HTMLElement | null>,
  {
    className,
    create,
    draw,
    isBusy,
  }: {
    className: string;
    // 下載資料並建立繪製器；無法繪製時為 null。isForced 是訪客自己選擇開啟，沒有顯示卡加速也照樣畫
    create: (canvas: HTMLCanvasElement, isForced: boolean) => Promise<Renderer | null>;
    // clock 是開始繪製後的秒數，elapsed 是距離上一格的毫秒數；還在計算、沒有畫時傳回 false，這段不算跑不動
    draw: (renderer: Renderer, clock: number, elapsed: number) => void | false;
    // 正在播放或操作，要用最高的更新率
    isBusy: () => boolean;
  },
) {
  const effects = useEffects();
  const isOn = effects === "on";
  const [isLive, setIsLive] = useState(false);
  // 開始之後才發現畫不出來、跑不動或資料下載失敗
  const [isUnavailable, setIsUnavailable] = useState(false);
  const createRenderer = useEffectEvent(create);
  const drawFrame = useEffectEvent(draw);
  const isFast = useEffectEvent(isBusy);

  useEffect(() => {
    if (!isOn) return;
    const stage = stageRef.current!;
    const controller = new AbortController();
    const { signal } = controller;
    // 釋放過的環境無法在同一個 canvas 重建，因此每次都建立新的
    const canvas = document.createElement("canvas");
    canvas.className = className;
    let renderer: Renderer | null = null;
    let request = 0;
    let isVisible = true;
    let isLowered = false;
    let clock = 0;

    function run() {
      cancelAnimationFrame(request);
      if (!renderer || !isVisible || document.hidden) return;
      let previous: number | null = null;
      let samples: number[] = [];

      const checkSpeed = (gap: number) => {
        samples.push(Math.min(gap, MAX_SAMPLE));
        const measured = samples.slice(WARM_UP_COUNT);
        const total = measured.reduce((sum, value) => sum + value, 0);
        const isTooLong = measured.length >= MIN_SAMPLE_COUNT && total > MAX_SAMPLE_TIME;
        if (measured.length < SAMPLE_COUNT && !isTooLong) return;
        samples = [];
        measured.sort((a, b) => a - b);
        if (measured[measured.length >> 1] <= MAX_FRAME_MS) return;
        if (isLowered || window.devicePixelRatio <= 1) {
          setIsUnavailable(true);
          reportSlowEffects();
          return;
        }
        renderer!.setMaxPixelRatio(1);
        isLowered = true;
      };

      request = requestAnimationFrame(function tick(now) {
        // 換頁時元素已經移除，下一格可能比清理早執行
        if (!canvas.isConnected) return;
        request = requestAnimationFrame(tick);
        const gap = previous === null ? 0 : now - previous;
        // 留一點餘裕，60 Hz 的螢幕才會剛好每兩格畫一次
        if (previous !== null && !isFast() && gap < IDLE_INTERVAL - 4) return;
        const elapsed = Math.min(gap, MAX_GAP);
        previous = now;
        clock += elapsed / 1000;
        if (drawFrame(renderer!, clock, elapsed) === false) samples = [];
        else checkSpeed(gap);
      });
    }

    async function start() {
      setIsUnavailable(false);
      try {
        await whenIdle(signal);
        if (signal.aborted) return;
        await whenNear(stage, signal);
        if (signal.aborted) return;
        const created = await createRenderer(canvas, hasChosenEffects());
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

    const observer = new IntersectionObserver((entries) => {
      isVisible = entries.at(-1)!.isIntersecting;
      run();
    });
    observer.observe(stage);
    // 切走分頁時停止，回來時重新計時，中間的間隔才不會被當成跑不動
    document.addEventListener("visibilitychange", run, { signal });

    return () => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(request);
      canvas.remove();
      renderer?.destroy();
      setIsLive(false);
    };
  }, [isOn, stageRef, className]);

  return { isLive, isUnavailable: isUnavailable && effects !== "off" };
}
