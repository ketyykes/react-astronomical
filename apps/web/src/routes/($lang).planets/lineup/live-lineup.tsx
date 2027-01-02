import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import { createPortal } from "react-dom";

import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";
import type { PlanetId } from "@/lib/astronomy/planets.server";

import { LineupControls } from "./lineup-controls";
import type { LineupRenderer } from "./lineup-renderer";
import { getLook, LOOK_DAYS, PLANET_IDS, type PlanetLooks, STILL_SIZE } from "./planet-looks";

// 播放時每秒幾天
const DAYS_PER_SECOND = 14;
// 播放時每天轉幾度；真正的自轉快得多，這裡只示意
const SPIN = 3;

export interface LiveLineupProps {
  looks: PlanetLooks;
  peaks: Partial<Record<PlanetId, number>>;
  // 第幾天與那一天的日期；日期由外層排版，名稱下方的數字也跟著變
  day: number;
  date: string;
  onDayChange: (day: number) => void;
  controlsRef: RefObject<HTMLElement | null>;
}

/** 蓋在靜態圖上、會隨日期變化的七顆行星；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveLineup({
  looks,
  peaks,
  day,
  date,
  onDayChange,
  controlsRef,
}: LiveLineupProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const playback = usePlayback({
    start: 0,
    end: LOOK_DAYS,
    opening: 0,
    openingEnd: 0,
    getRate: () => DAYS_PER_SECOND,
  });

  const live = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createLineupRenderer } = await import("./lineup-renderer");
      return createLineupRenderer(canvas, isForced);
    },
    isBusy: () => playback.isMoving,
    draw(renderer: LineupRenderer, _clock, elapsed) {
      if (playback.isMoving) playback.advance(elapsed);
      // 行星的位置與比例直接取自靜態的版面，換成即時畫面時完全重合
      const stage = stageRef.current!.getBoundingClientRect();
      const places = stageRef.current!.parentElement!.querySelectorAll("[data-planet]");
      const boxes = [...places].map((place) => place.getBoundingClientRect());
      renderer.draw({
        planets: PLANET_IDS.map((id, index) => ({
          id,
          x: boxes[index].left + boxes[index].width / 2 - stage.left,
          y: boxes[index].top + boxes[index].height / 2 - stage.top,
          look: getLook(looks, id, playback.value),
        })),
        arcsec: boxes[0].width / STILL_SIZE,
        longitude: -playback.value * SPIN,
      });
    },
  });

  const reportDay = useEffectEvent(onDayChange);
  const shownDay = Math.round(playback.value);
  // 即時畫面消失後，數字要和第 0 天的靜態圖一致
  useEffect(() => reportDay(live.isLive ? shownDay : 0), [shownDay, live.isLive]);
  useEffect(() => () => reportDay(0), []);

  /** 控制項在畫面下方，舞台完全捲出去時先捲回來 */
  function showStage() {
    const { top, bottom } = stageRef.current!.getBoundingClientRect();
    if (bottom <= 0 || top >= window.innerHeight) {
      stageRef.current!.scrollIntoView({ block: "nearest" });
    }
  }

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(live.isUnavailable && !live.isLive) || undefined}
        className="absolute inset-0"
      />
      {live.isLive &&
        createPortal(
          <LineupControls
            date={date}
            day={day}
            peaks={peaks}
            isPlaying={playback.isPlaying}
            onPlay={() => {
              showStage();
              playback.togglePlay();
            }}
            onDay={playback.moveTo}
            onJump={(to) => {
              showStage();
              playback.jumpTo(to);
            }}
          />,
          controlsRef.current!,
        )}
    </>
  );
}
