import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { getJump, WORLDS, type WorldId } from "@/lib/physics/gravity";

import type { JumpRenderer } from "./jump-renderer";
import { getMotion, RECOVERY, WIND_UP } from "./jump-scene";

// 換星球時變暗、變亮各花多久（毫秒）
const FADE_DURATION = 420;

const getRatio = (id: WorldId) => WORLDS.find((world) => world.id === id)!.ratio;

interface Shown {
  // 畫面上的星球；還沒畫過時為 null
  world: WorldId | null;
  // 畫面的亮度；換星球時先變暗再變亮
  level: number;
  // 起跳後的秒數，蹲下時為負值；沒有在跳時為 null
  seconds: number | null;
  // 已經自動跳過一次
  hasJumped: boolean;
}

/** 特效開啟時，在 stageRef 畫出兩個人在選取的星球上同時起跳 */
export function useLiveJump(stageRef: RefObject<HTMLElement | null>, selected: WorldId) {
  const [shown, setShown] = useState<Shown>({
    world: null,
    level: 1,
    seconds: null,
    hasJumped: false,
  });
  // 每一格都由這裡往前走；畫得慢時 React 可能還沒更新，只看 state 會漏算時間
  const shownRef = useRef(shown);
  const show = (next: Shown) => {
    shownRef.current = next;
    setShown(next);
  };

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createJumpRenderer } = await import("./jump-renderer");
      // 重新建立時只有選取的星球算好了，從它開始畫
      show({ ...shownRef.current, world: null, level: 1 });
      return createJumpRenderer(canvas, isForced, selected);
    },
    isBusy() {
      const { world, level, seconds } = shownRef.current;
      return world !== selected || level < 1 || seconds !== null;
    },
    draw(renderer: JumpRenderer, _clock, elapsed) {
      const next = advance(shownRef.current, elapsed, renderer.isReady(selected));
      if (!next) return false;
      if (next !== shownRef.current) show(next);
      const world = next.world!;
      const seconds = next.seconds ?? Infinity;
      renderer.draw({
        world,
        motion: getMotion(getRatio(world), seconds),
        earthMotion: getMotion(1, seconds),
        level: next.level,
      });
    },
  });

  /** 下一格的狀態；選取的星球還在計算、沒有東西可以畫時為 null */
  function advance(current: Shown, elapsed: number, isReady: boolean): Shown | null {
    const { world, level, seconds, hasJumped } = current;
    if (world !== selected) {
      // 第一個星球直接出現，不必變化
      if (world === null) return isReady ? { ...current, world: selected } : null;
      const darker = Math.max(0, level - elapsed / FADE_DURATION);
      if (darker > 0) return { ...current, level: darker };
      // 換過來、變亮之後馬上跳
      return isReady ? { world: selected, level: 0.001, seconds: -WIND_UP, hasJumped: true } : null;
    }
    if (level < 1) return { ...current, level: Math.min(1, level + elapsed / FADE_DURATION) };
    if (seconds !== null) {
      const later = seconds + elapsed / 1000;
      const last = Math.max(getJump(getRatio(world)).time, getJump(1).time) + RECOVERY;
      return { ...current, seconds: later < last ? later : null };
    }
    if (hasJumped) return current;
    // 第一次捲到看得到一半時自動跳
    const box = stageRef.current!.getBoundingClientRect();
    const isInView = box.bottom > 0 && box.top + box.height / 2 < window.innerHeight;
    return isInView ? { ...current, seconds: -WIND_UP, hasJumped: true } : current;
  }

  return {
    isLive,
    isUnavailable,
    world: shown.world,
    seconds: shown.seconds,
    hasJumped: shown.hasJumped,
    isJumping: shown.world !== selected || shown.level < 1 || shown.seconds !== null,
    jump() {
      if (shownRef.current.seconds !== null) return;
      show({ ...shownRef.current, seconds: -WIND_UP, hasJumped: true });
    },
  };
}
