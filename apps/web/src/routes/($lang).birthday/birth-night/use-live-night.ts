import { type RefObject, useRef, useState } from "react";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";
import type { StarData } from "@/lib/astronomy/sky-frame";
import { lookAt } from "@/lib/live-sky/night-scene";
import { turnHead, type ViewDirection } from "@/lib/live-sky/view-direction";

import type { BirthNight, Highlight } from "./birth-night.server";
import type { NightRenderer } from "./night-renderer";

// 第一次看到時，由日落播到 openingEnd 的秒數
const OPENING_SECONDS = 10;
// 之後每秒前進的毫秒數；整晚約半分鐘
const RATE = 25 * 60_000;
// 轉向某個天體花的時間（毫秒），與時刻的移動相同
const TURN_DURATION = 2600;
const MAX_ALTITUDE = 70;

interface Turn {
  from: ViewDirection;
  to: ViewDirection;
  elapsed: number;
}

/** 特效開啟時，在 stageRef 畫出生那晚從日落到日出的星空 */
export function useLiveNight(
  stageRef: RefObject<HTMLElement | null>,
  { frame, openingEnd, view: startView }: BirthNight,
) {
  const { advance, value, isMoving, ...playback } = usePlayback({
    start: frame.start,
    end: frame.end,
    opening: frame.start,
    openingEnd,
    getRate: (time) =>
      time < openingEnd ? Math.min(RATE, (openingEnd - frame.start) / OPENING_SECONDS) : RATE,
  });
  const [{ view, turn }, setState] = useState<{ view: ViewDirection; turn: Turn | null }>({
    view: startView,
    turn: null,
  });
  const [names, setNames] = useState<StarData | null>(null);
  const drawnRef = useRef("");
  const shown = [value, view.azimuth, view.altitude].join();

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const [{ createNightRenderer }, module] = await Promise.all([
        import("./night-renderer"),
        import("@/lib/astronomy/star-data.json"),
      ]);
      const data = module.default as unknown as StarData;
      setNames(data);
      return createNightRenderer(canvas, data.constellationLines, isForced);
    },
    isBusy: () => isMoving || turn !== null || drawnRef.current !== shown,
    draw(renderer: NightRenderer) {
      drawnRef.current = shown;
      renderer.draw(frame, value, view);
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時仍要前進
  useAnimationFrame(isLive && (isMoving || turn !== null), (elapsed) => {
    const box = stageRef.current?.getBoundingClientRect();
    // 捲到看得到一半才開始播放，捲過頭時停下來等
    if (!box || box.bottom < 0 || box.top + box.height / 2 > window.innerHeight) return;
    advance(elapsed);
    setState((current) => {
      if (!current.turn) return current;
      const { from, to, elapsed: passed } = current.turn;
      const total = passed + elapsed;
      const ratio = Math.min(1, total / TURN_DURATION);
      const eased = ratio * ratio * (3 - 2 * ratio);
      // 走較近的那一邊
      const around = ((to.azimuth - from.azimuth + 540) % 360) - 180;
      return {
        view: {
          azimuth: (from.azimuth + around * eased + 360) % 360,
          altitude: from.altitude + (to.altitude - from.altitude) * eased,
        },
        turn: ratio === 1 ? null : { from, to, elapsed: total },
      };
    });
  });

  return {
    ...playback,
    isLive,
    isUnavailable,
    names,
    time: value,
    view,
    turn(yaw: number, pitch: number) {
      setState((current) => ({
        view: turnHead(current.view, yaw, pitch, MAX_ALTITUDE),
        turn: null,
      }));
    },
    lookAtHighlight(highlight: Highlight) {
      playback.jumpTo(highlight.time);
      setState(({ view: from }) => ({
        view: from,
        turn: { from, to: lookAt(highlight), elapsed: 0 },
      }));
    },
  };
}
