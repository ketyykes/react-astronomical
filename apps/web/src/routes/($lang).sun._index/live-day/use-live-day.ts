import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { SunDay } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";
import { getDaySun } from "@/lib/live-sky/sun-light";

import { getDayMinute } from "../light-phases";
import type { DayRenderer } from "./day-renderer";
import { getMinuteTime, getPlayRate } from "./day-scene";

const DAY_MINUTES = 1440;
// 一開始在日落前幾分鐘，和靜態圖相同
const OPENING_MINUTES = 10;
// 播放一整天時，在第一道曙光之前與天色全黑之後多播一會兒
const MARGIN_MINUTES = 30;
// 跳到另一個時刻花的時間（毫秒）
const JUMP_DURATION = 2400;

interface Motion {
  from: number;
  to: number;
  // 跳到某個時刻時，已經過的毫秒數；播放時為 null，速度依太陽的高度
  elapsed: number | null;
}

/** 特效開啟時，在 stageRef 畫這一天的天空；時刻是當地時鐘的分鐘 */
export function useLiveDay(stageRef: RefObject<HTMLElement | null>, day: SunDay, city: City) {
  const { timeZone } = city;
  const toMinute = (time: number) => getDayMinute(time, day.date, timeZone);
  const opening = toMinute(day.evening.horizon) - OPENING_MINUTES;
  const [minute, setMinute] = useState(opening);
  // 第一次看到時由日落前播到藍調時刻結束
  const firstPlay: Motion = {
    from: opening,
    to: limit(toMinute(day.evening.civil ?? day.evening.horizon)),
    elapsed: null,
  };
  const [motion, setMotion] = useState<Motion | null>(firstPlay);

  // 換日期或城市時回到日落前；還沒看到天空就換的，看到時仍會播放
  const key = `${day.date} ${city.id}`;
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) {
    setShownKey(key);
    setMinute(opening);
    setMotion(motion?.elapsed === null && motion.from === minute ? firstPlay : null);
  }

  const drawnRef = useRef<number | null>(null);
  const { isLive } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createDayRenderer } = await import("./day-renderer");
      return createDayRenderer(canvas, isForced);
    },
    isBusy: () => motion !== null || drawnRef.current !== minute,
    draw(renderer: DayRenderer, clock, elapsed) {
      if (motion && isInView()) move(motion, elapsed);
      drawnRef.current = minute;
      renderer.draw(getMinuteTime(minute, day, timeZone), day, city, clock);
    },
  });

  /** 大螢幕一打開就看得到天空的上緣，等捲到一半才開始播放 */
  function isInView() {
    const { top, height } = stageRef.current!.getBoundingClientRect();
    return top + height / 2 < window.innerHeight;
  }

  function move({ from, to, elapsed }: Motion, passed: number) {
    if (elapsed === null) {
      const { altitude } = getDaySun(getMinuteTime(minute, day, timeZone), city);
      const next = minute + (getPlayRate(altitude) * passed) / 1000;
      setMinute(Math.min(next, to));
      if (next >= to) setMotion(null);
      return;
    }
    const total = elapsed + passed;
    const ratio = Math.min(1, total / JUMP_DURATION);
    setMinute(from + (to - from) * ratio * ratio * (3 - 2 * ratio));
    setMotion(ratio === 1 ? null : { from, to, elapsed: total });
  }

  return {
    isLive,
    minute,
    isPlaying: motion !== null && motion.elapsed === null,
    moveTo(value: number) {
      setMotion(null);
      setMinute(value);
    },
    jumpTo(value: number) {
      setMotion({ from: minute, to: value, elapsed: 0 });
    },
    togglePlay() {
      if (motion && motion.elapsed === null) {
        setMotion(null);
        return;
      }
      const start = limit(toMinute(day.morning.civil ?? day.morning.horizon) - MARGIN_MINUTES);
      const end = limit(toMinute(day.evening.nautical ?? day.evening.horizon) + MARGIN_MINUTES);
      const isDone = minute >= end - 1;
      if (isDone) setMinute(start);
      setMotion({ from: isDone ? start : minute, to: end, elapsed: null });
    },
  };
}

const limit = (minute: number) => Math.min(DAY_MINUTES - 1, Math.max(0, minute));
