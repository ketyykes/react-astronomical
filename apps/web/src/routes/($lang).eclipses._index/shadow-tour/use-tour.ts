import { useState } from "react";

import {
  addTurn,
  blendPoses,
  getHours,
  getPose,
  NO_TURN,
  type Pose,
  type TotalEclipse,
  type Turn,
} from "./tour-scene";

// 一次日全食播多久、換下一次飛多久（毫秒）
const PLAY_DURATION = 12_000;
const FLIGHT_DURATION = 3200;

interface TourState {
  index: number;
  // 月影走了多少（0–1）
  progress: number;
  // one 是播完這一次就停，all 是接著播下一次
  mode: "stopped" | "one" | "all";
  turn: Turn;
  // 正在飛往這一次；from 開頭的是出發時的畫面，途中再換一次也接得上
  flight: {
    from: Pose;
    fromIndex: number;
    fromProgress: number;
    fromLevel: number;
    elapsed: number;
  } | null;
}

/** 依序看各次日全食的播放狀態；每格由頁面呼叫 advance 往前走 */
export function useTour(eclipses: TotalEclipse[]) {
  const [state, setState] = useState<TourState>({
    index: 0,
    progress: 0,
    // 第一次看到時只播最近的一次
    mode: "one",
    turn: NO_TURN,
    flight: null,
  });
  const last = eclipses.length - 1;

  function getView({ index, progress, turn, flight }: TourState) {
    const eclipse = eclipses[index];
    const hours = getHours(eclipse, progress);
    const pose = getPose(eclipse, hours, turn);
    if (!flight) return { pose, index, hours, level: 1 };
    const ratio = Math.min(1, flight.elapsed / FLIGHT_DURATION);
    const eased = ratio * ratio * (3 - 2 * ratio);
    // 前半段是上一次的影子淡出，後半段換成這一次
    const isLeaving = ratio < 0.5;
    return {
      pose: blendPoses(flight.from, pose, eased),
      index: isLeaving ? flight.fromIndex : index,
      hours: isLeaving ? getHours(eclipses[flight.fromIndex], flight.fromProgress) : hours,
      level: isLeaving ? flight.fromLevel * (1 - 2 * ratio) : 2 * ratio - 1,
    };
  }

  function flyTo(current: TourState, index: number, mode: TourState["mode"]): TourState {
    const view = getView(current);
    const isLeaving = current.flight && current.flight.elapsed < FLIGHT_DURATION / 2;
    return {
      index,
      progress: 0,
      mode,
      turn: NO_TURN,
      flight: {
        from: view.pose,
        fromIndex: view.index,
        fromProgress: isLeaving ? current.flight!.fromProgress : current.progress,
        fromLevel: view.level,
        elapsed: 0,
      },
    };
  }

  return {
    index: state.index,
    progress: state.progress,
    isPlaying: state.mode !== "stopped",
    isContinuous: state.mode === "all",
    isFlying: state.flight !== null,
    view: getView(state),
    advance(passed: number) {
      setState((current) => {
        const { flight, mode, index } = current;
        if (flight) {
          const elapsed = flight.elapsed + passed;
          return { ...current, flight: elapsed < FLIGHT_DURATION ? { ...flight, elapsed } : null };
        }
        if (mode === "stopped") return current;
        const progress = current.progress + passed / PLAY_DURATION;
        if (progress < 1) return { ...current, progress };
        const isDone = mode === "one" || index === last;
        return isDone
          ? { ...current, progress: 1, mode: "stopped" }
          : flyTo({ ...current, progress: 1 }, index + 1, "all");
      });
    },
    /** 播完時接著播下一次，最後一次播完就回到第一次 */
    togglePlay() {
      setState((current) => {
        if (current.mode !== "stopped") return { ...current, mode: "stopped" };
        if (current.progress < 1) return { ...current, mode: "all" };
        return flyTo(current, current.index === last ? 0 : current.index + 1, "all");
      });
    },
    pick(index: number) {
      setState((current) => flyTo(current, index, current.mode === "all" ? "all" : "one"));
    },
    /** 前後換一次；到頭時繞回另一端 */
    step(by: 1 | -1) {
      setState((current) =>
        flyTo(
          current,
          (current.index + by + eclipses.length) % eclipses.length,
          current.mode === "all" ? "all" : "one",
        ),
      );
    },
    /** 還在飛的時候繼續飛完，落在新的時刻 */
    moveTo(progress: number) {
      setState((current) => ({ ...current, progress, mode: "stopped" }));
    },
    turnBy(by: Turn) {
      setState((current) => ({ ...current, turn: addTurn(current.turn, by) }));
    },
  };
}
