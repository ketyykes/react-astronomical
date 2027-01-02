import { useState } from "react";

import { turnHead, type ViewDirection } from "@/lib/live-sky/view-direction";

import { MAX_ALTITUDE } from "./look-up-scene";

// 轉到某個方向花的時間（毫秒）
const TURN_DURATION = 1800;
const RAISE_DURATION = 3600;
// 第一次看到時，由地平線抬起頭來
const RAISE_FROM = 9;

interface Turn {
  from: ViewDirection;
  to: ViewDirection;
  elapsed: number;
  duration: number;
}

/** 看的方向；轉頭途中由頁面每格呼叫 advance。place 是城市與日期，換了而訪客還沒有自己轉過頭時，回到 start */
export function useHeadTurn(start: ViewDirection, place: string) {
  const [state, setState] = useState<{
    place: string;
    view: ViewDirection;
    turn: Turn | null;
    // 抬過頭或訪客自己轉過頭，就不再自動抬頭
    hasRaised: boolean;
    hasChosen: boolean;
  }>({ place, view: start, turn: null, hasRaised: false, hasChosen: false });
  if (state.place !== place) {
    setState({ ...state, place, ...(!state.hasChosen && { view: start, turn: null }) });
  }
  const { view, turn, hasChosen } = state;

  return {
    view,
    // 轉完之後的方向；沒有即時畫面時直接看這裡
    target: turn?.to ?? view,
    isTurning: turn !== null,
    hasChosen,
    advance(passed: number) {
      setState((current) => {
        if (!current.turn) return current;
        const { from, to, elapsed, duration } = current.turn;
        const total = elapsed + passed;
        const ratio = Math.min(1, total / duration);
        const eased = ratio * ratio * (3 - 2 * ratio);
        // 走較近的那一邊
        const around = ((to.azimuth - from.azimuth + 540) % 360) - 180;
        return {
          ...current,
          view: {
            azimuth: (from.azimuth + around * eased + 360) % 360,
            altitude: from.altitude + (to.altitude - from.altitude) * eased,
          },
          turn: ratio === 1 ? null : { from, to, elapsed: total, duration },
        };
      });
    },
    /** 低頭再抬到現在看的方向 */
    raise() {
      setState((current) => {
        if (current.hasRaised || current.hasChosen) return current;
        const from = { ...current.view, altitude: RAISE_FROM };
        return {
          ...current,
          view: from,
          turn: { from, to: current.view, elapsed: 0, duration: RAISE_DURATION },
          hasRaised: true,
        };
      });
    },
    /** isInstant 時不轉過去，直接換成那個方向 */
    turnTo(to: ViewDirection, isInstant: boolean) {
      setState((current) => ({
        ...current,
        view: isInstant ? to : current.view,
        turn: isInstant ? null : { from: current.view, to, elapsed: 0, duration: TURN_DURATION },
        hasChosen: true,
      }));
    },
    turnBy(yaw: number, pitch: number) {
      setState((current) => ({
        ...current,
        view: turnHead(current.view, yaw, pitch, MAX_ALTITUDE),
        turn: null,
        hasChosen: true,
      }));
    },
  };
}
