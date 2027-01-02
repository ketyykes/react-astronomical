import { type RefObject, useRef, useState } from "react";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLiveCanvas } from "@/hooks/use-live-canvas";

import type { FlybyRenderer, FlybyFrame } from "./flyby-renderer";
import { addTurn, CLOSEST_TIME, getPlayRate, SPAN_MINUTES, type ViewMode } from "./flyby-scene";

const MINUTE = 60_000;
const DEGREE = Math.PI / 180;
/** 一開始的時刻，和靜態圖相同；第一次看到時由這裡播到最接近之後 */
const OPENING_MINUTES = -45;
const FIRST_PLAY_END = 120;
// 跳到另一個時刻花的時間（毫秒）
const JUMP_DURATION = 2600;
const NO_TURN = { latitude: 0, longitude: 0 };

interface Motion {
  from: number;
  to: number;
  // 跳到某個時刻時，已經過的毫秒數；播放時為 null，速度依離地球多遠
  elapsed: number | null;
}

// minutes 是離最接近的時刻幾分鐘
interface FlybyState extends Omit<FlybyFrame, "time"> {
  minutes: number;
  motion: Motion | null;
}

const toTime = (minutes: number) => CLOSEST_TIME + minutes * MINUTE;

function advance(state: FlybyState, passed: number): FlybyState {
  const { minutes, motion } = state;
  if (!motion) return state;
  const { from, to, elapsed } = motion;
  if (elapsed === null) {
    const next = minutes + (getPlayRate(toTime(minutes)) * passed) / 1000;
    return next >= to ? { ...state, minutes: to, motion: null } : { ...state, minutes: next };
  }
  const total = elapsed + passed;
  const ratio = Math.min(1, total / JUMP_DURATION);
  return {
    ...state,
    minutes: from + (to - from) * ratio * ratio * (3 - 2 * ratio),
    motion: ratio === 1 ? null : { from, to, elapsed: total },
  };
}

/** 特效開啟時，在 stageRef 畫阿波菲斯掠過地球 */
export function useLiveFlyby(stageRef: RefObject<HTMLElement | null>) {
  const [state, setState] = useState<FlybyState>({
    mode: "ride",
    turn: NO_TURN,
    minutes: OPENING_MINUTES,
    motion: { from: OPENING_MINUTES, to: FIRST_PLAY_END, elapsed: null },
  });
  const { mode, turn, minutes, motion } = state;
  const time = toTime(minutes);
  const drawnRef = useRef<FlybyState | null>(null);

  const { isLive } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createFlybyRenderer } = await import("./flyby-renderer");
      return createFlybyRenderer(canvas, isForced);
    },
    isBusy: () => motion !== null || drawnRef.current !== state,
    draw(renderer: FlybyRenderer) {
      drawnRef.current = state;
      renderer.draw({ mode, time, turn });
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時時刻仍要前進
  useAnimationFrame(isLive && motion !== null, (elapsed) => {
    const box = stageRef.current?.getBoundingClientRect();
    // 捲到看得到一半才開始播放
    if (!box || box.top + box.height / 2 > window.innerHeight) return;
    setState((current) => advance(current, elapsed));
  });

  return {
    isLive,
    mode,
    turn,
    time,
    minutes,
    isPlaying: motion !== null && motion.elapsed === null,
    /** 換視角時回到原本的方向 */
    changeMode(next: ViewMode) {
      setState((current) => ({ ...current, mode: next, turn: NO_TURN }));
    },
    turnBy(yaw: number, pitch: number) {
      setState((current) => ({
        ...current,
        turn: addTurn(current.mode, toTime(current.minutes), current.turn, {
          latitude: pitch / DEGREE,
          longitude: yaw / DEGREE,
        }),
      }));
    },
    moveTo(value: number) {
      setState((current) => ({ ...current, minutes: value, motion: null }));
    },
    jumpTo(value: number) {
      setState((current) => ({
        ...current,
        motion: { from: current.minutes, to: value, elapsed: 0 },
      }));
    },
    togglePlay() {
      setState((current) => {
        if (current.motion?.elapsed === null) return { ...current, motion: null };
        const from = current.minutes >= SPAN_MINUTES - 1 ? -SPAN_MINUTES : current.minutes;
        return { ...current, minutes: from, motion: { from, to: SPAN_MINUTES, elapsed: null } };
      });
    },
  };
}
