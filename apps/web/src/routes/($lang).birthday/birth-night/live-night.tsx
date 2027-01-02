import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { BirthdayStarId } from "@/lib/astronomy/birthday-stars";
import type { City } from "@/lib/cities";
import { getNames } from "@/lib/live-sky/night-scene";

import { BirthNightOverlay } from "./birth-night-overlay";
import type { BirthNight } from "./birth-night.server";
import { NightControls } from "./night-controls";
import { useLiveNight } from "./use-live-night";

export interface LiveNightProps {
  night: BirthNight;
  starId: BirthdayStarId;
  city: City;
  controlsRef: RefObject<HTMLElement | null>;
}

/** 蓋在靜態畫面上、可以播放與轉頭的那一晚；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveNight({ night, starId, city, controlsRef }: LiveNightProps) {
  const { t } = useTranslation("birthday");
  const stageRef = useRef<HTMLDivElement>(null);
  const live = useLiveNight(stageRef, night);
  const handlers = useTurnDrag(live.turn);
  const { time, view } = live;

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(live.isUnavailable && !live.isLive) || undefined}
        className="absolute inset-0"
      />
      {live.isLive && live.names && (
        <>
          <BirthNightOverlay
            night={night}
            starId={starId}
            time={time}
            view={view}
            names={getNames(live.names, view, night.frame, time)}
          />
          <div
            {...handlers}
            role="application"
            aria-label={t("night.label")}
            tabIndex={0}
            className="absolute inset-x-0 top-[12%] bottom-0 cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
          />
          {createPortal(
            <NightControls
              night={night}
              starId={starId}
              city={city}
              time={time}
              view={view}
              playback={live}
            />,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );
}
