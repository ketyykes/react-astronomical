import { type RefObject, useRef, useState } from "react";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import type { DestinationId } from "@/lib/physics/time-dilation";

import type { WindowRenderer } from "./window-renderer";
import {
  advanceFlight,
  type Flight,
  type FlightState,
  HEADINGS,
  startMotion,
  turnFlight,
} from "./window-scene";

const FORWARD = { yaw: 0, pitch: 0 };
const BACKWARD = { yaw: 180, pitch: 0 };
// 加速與轉頭花的時間（毫秒）；第一次出發時慢一些，才看得清楚星星怎麼移動
const MOVE_DURATION = 2400;
const DEPARTURE_DURATION = 7000;

/** 特效開啟時，在 stageRef 畫從船上看到的星空；先停著，再加速到 beta */
export function useLiveWindow(
  stageRef: RefObject<HTMLElement | null>,
  trip: DestinationId,
  beta: number,
) {
  const [state, setState] = useState<FlightState>(() =>
    startMotion({ flight: { beta: 0, view: FORWARD }, motion: null }, { beta }, DEPARTURE_DURATION),
  );
  const { flight, motion } = state;
  // 拖曳和繪製可能在同一格發生，都要接著最新的狀態改
  const moveTo = (target: Partial<Flight>) =>
    setState((current) => startMotion(current, target, MOVE_DURATION));

  // 上方的計算機換了速度，就跟著改變
  const [lastBeta, setLastBeta] = useState(beta);
  if (lastBeta !== beta) {
    setLastBeta(beta);
    moveTo({ beta });
  }

  const turnedRef = useRef(false);
  const { isLive } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createWindowRenderer } = await import("./window-renderer");
      return createWindowRenderer(canvas, isForced);
    },
    isBusy: () => motion !== null || turnedRef.current,
    draw(renderer: WindowRenderer, _clock, elapsed) {
      turnedRef.current = false;
      if (motion) setState((current) => advanceFlight(current, elapsed));
      renderer.draw(HEADINGS[trip], flight.beta, flight.view);
    },
  });

  return {
    isLive,
    ...flight,
    // 正要改變成的速度，按鈕依它標示
    targetBeta: motion?.to.beta ?? flight.beta,
    changeSpeed: (value: number) => moveTo({ beta: value }),
    lookAhead: () => moveTo({ view: FORWARD }),
    lookBehind: () => moveTo({ view: BACKWARD }),
    turn(right: number, up: number) {
      turnedRef.current = true;
      setState((current) => turnFlight(current, right, up));
    },
  };
}
