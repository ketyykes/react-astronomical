import { type RefObject, useRef, useState } from "react";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLiveCanvas } from "@/hooks/use-live-canvas";

import type { MoonRenderer } from "./live-moon/moon-renderer";
import { getViewAt, mixViews, MONTH_NIGHTS, type MoonView } from "./moon-view";

/** 畫布比月面大這麼多倍，留給光暈 */
export const CANVAS_EXTENT = 1.5;
const NIGHTS_PER_MS = 2 / 1000;
// 換日期或拖曳滑桿時，月面大約這麼多毫秒追上
const EASE_MS = 220;
// 差距小於這麼多度就算到了
const SETTLED = 0.05;

/**
 * 特效開啟時，在 stageRef 裡畫即時的月面，可以播放從那天起的一個月。
 * views 是從 date 起每天晚上的月面；position 是第幾晚，播放時有小數
 */
export function useMoonMonth(
  stageRef: RefObject<HTMLElement | null>,
  { date, views, isFlipped }: { date: string; views: MoonView[]; isFlipped: boolean },
) {
  const [position, setPosition] = useState(0);
  const [isStarted, setIsStarted] = useState(false);
  const [shownDate, setShownDate] = useState(date);
  if (date !== shownDate) {
    setShownDate(date);
    setPosition(0);
    setIsStarted(false);
  }

  const target = getViewAt(views, position);
  const viewRef = useRef(target);
  const isMovingRef = useRef(false);

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "size-full animate-in fade-in duration-700",
    async create(canvas, isForced) {
      const { createMoonRenderer } = await import("./live-moon/moon-renderer");
      // 靜態的月面是平均大小，出現後再變成那一晚的大小
      viewRef.current = { ...target, size: 1 };
      return createMoonRenderer(canvas, isForced);
    },
    isBusy: () => isMovingRef.current,
    draw(renderer: MoonRenderer, _clock, elapsed) {
      const next = mixViews(viewRef.current, target, 1 - Math.exp(-elapsed / EASE_MS));
      isMovingRef.current = Math.abs(next.sunLongitude - target.sunLongitude) > SETTLED;
      viewRef.current = next;
      renderer.draw(next, { extent: CANVAS_EXTENT, isFlipped });
    },
  });

  // 月面消失時不繼續播放，再出現時由頭開始
  const [wasLive, setWasLive] = useState(isLive);
  if (wasLive !== isLive) {
    setWasLive(isLive);
    setPosition(0);
    setIsStarted(false);
  }

  const isPlaying = isLive && isStarted && position < MONTH_NIGHTS;
  useAnimationFrame(isPlaying, (elapsed) =>
    setPosition((value) => Math.min(MONTH_NIGHTS, value + elapsed * NIGHTS_PER_MS)),
  );

  const night = isLive ? Math.round(position) : 0;
  return {
    isLive,
    isUnavailable,
    isPlaying,
    night,
    moveTo(value: number) {
      setIsStarted(false);
      setPosition(value);
    },
    togglePlay() {
      if (isPlaying) {
        setIsStarted(false);
        setPosition(night);
        return;
      }
      // 已經在終點時從頭開始
      if (position >= MONTH_NIGHTS) setPosition(0);
      setIsStarted(true);
    },
  };
}

export type MoonMonth = ReturnType<typeof useMoonMonth>;
