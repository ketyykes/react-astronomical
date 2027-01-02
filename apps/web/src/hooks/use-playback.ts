import { useState } from "react";

// 跳到另一個時刻花的時間（毫秒）
const JUMP_DURATION = 2600;

interface Motion {
  from: number;
  to: number;
  // 跳到某個時刻時，已經過的毫秒數；播放時為 null，速度依當時的時刻
  elapsed: number | null;
  // 跳到之後接著播到哪裡
  playTo?: number;
}

interface PlaybackOptions {
  // 可以看的第一個與最後一個時刻；單位由各頁決定
  start: number;
  end: number;
  // 一開始的時刻，以及第一次看到時自動播到哪裡
  opening: number;
  openingEnd: number;
  // 播放時每秒前進多少
  getRate: (value: number) => number;
}

/** 播放、跳到某個時刻與拖曳滑桿共用的時刻；每格由頁面呼叫 advance 往前走 */
export function usePlayback({ start, end, opening, openingEnd, getRate }: PlaybackOptions) {
  const [{ value, motion }, setState] = useState<{ value: number; motion: Motion | null }>({
    value: opening,
    motion: openingEnd === opening ? null : { from: opening, to: openingEnd, elapsed: null },
  });

  return {
    value,
    isMoving: motion !== null,
    isPlaying: motion !== null && motion.elapsed === null,
    advance(passed: number) {
      setState((current) => {
        if (!current.motion) return current;
        const { from, to, elapsed, playTo } = current.motion;
        if (elapsed === null) {
          const next = current.value + (getRate(current.value) * passed) / 1000;
          return next >= to ? { value: to, motion: null } : { ...current, value: next };
        }
        const total = elapsed + passed;
        const ratio = Math.min(1, total / JUMP_DURATION);
        if (ratio === 1 && playTo !== undefined) {
          return { value: to, motion: { from: to, to: playTo, elapsed: null } };
        }
        return {
          value: from + (to - from) * ratio * ratio * (3 - 2 * ratio),
          motion: ratio === 1 ? null : { from, to, elapsed: total, playTo },
        };
      });
    },
    moveTo(next: number) {
      setState({ value: next, motion: null });
    },
    /** 給 playTo 時，到了之後接著播到那裡 */
    jumpTo(next: number, playTo?: number) {
      setState((current) => ({
        ...current,
        motion: { from: current.value, to: next, elapsed: 0, playTo },
      }));
    },
    /** 已經播到最後時，從頭開始 */
    togglePlay() {
      setState((current) => {
        if (current.motion?.elapsed === null) return { ...current, motion: null };
        const from = end - current.value < (end - start) / 500 ? start : current.value;
        return { value: from, motion: { from, to: end, elapsed: null } };
      });
    },
  };
}
