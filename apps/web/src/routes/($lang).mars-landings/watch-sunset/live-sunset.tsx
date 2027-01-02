import { type CSSProperties, type RefObject, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { MomentText } from "@/components/moment-text";
import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useElementSize } from "@/hooks/use-element-size";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { LandingMission } from "@/lib/landings/landing-page.server";
import { addTurn, projectLook, turnCamera } from "@/lib/live-surface/camera";

import { SolControls } from "./sol-controls";
import type { SolRenderer } from "./sol-renderer";
import {
  DARK_ALTITUDE,
  getNight,
  getOpening,
  getPlayRate,
  getSolCamera,
  getSolView,
  getSunRadius,
  getSunTimes,
  getTime,
  type Sol,
} from "./sol-scene";
import { useSolText } from "./use-sol-text";

export interface LiveSunsetProps {
  controlsRef: RefObject<HTMLElement | null>;
  site: LandingMission;
  sol: Sol;
}

/** 站在火星上的立體畫面，蓋在靜態的圖上；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveSunset({ controlsRef, site, sol }: LiveSunsetProps) {
  const { t } = useTranslation("mars-landings");
  const { getMoment } = useSolText();
  const stageRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(stageRef);
  const times = getSunTimes(sol, site);
  const [opening, openingEnd] = getOpening(times);
  const playback = usePlayback({
    start: 0,
    end: 24,
    opening,
    openingEnd,
    getRate: (hour) => getPlayRate(getSolView(sol, site, hour).sun.altitude),
  });
  const [turn, setTurn] = useState<[yaw: number, pitch: number]>([0, 0]);

  // 換地點時，從那裡的日落重新看起
  const [shownId, setShownId] = useState(site.id);
  if (shownId !== site.id) {
    setShownId(site.id);
    setTurn([0, 0]);
    playback.jumpTo(opening, openingEnd);
  }

  const hour = playback.value;
  const view = getSolView(sol, site, hour);
  const goal = getSolCamera(sol, site, hour);
  const camera = turnCamera(goal, ...turn);
  const handlers = useTurnDrag((yaw, pitch) =>
    setTurn((current) => addTurn(goal, current, [yaw, pitch])),
  );
  const drawnRef = useRef("");
  const wanted = [site.id, hour, ...turn].join();

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createSolRenderer } = await import("./sol-renderer");
      return createSolRenderer(canvas, isForced);
    },
    isBusy: () => playback.isMoving || drawnRef.current !== wanted,
    draw(renderer: SolRenderer) {
      drawnRef.current = wanted;
      renderer.draw({ view, camera, sunRadius: getSunRadius(sol) });
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時時刻仍要前進
  useAnimationFrame(isLive && playback.isMoving, (elapsed) => {
    const box = stageRef.current?.getBoundingClientRect();
    // 捲到看得到一半才播
    if (!box || box.bottom <= 0 || box.top + box.height / 2 >= window.innerHeight) return;
    playback.advance(elapsed);
  });

  /** 控制項在畫面下方，舞台完全捲出去時先捲回來 */
  function showStage() {
    if (stageRef.current!.getBoundingClientRect().bottom > 0) return;
    stageRef.current!.scrollIntoView({ block: "nearest" });
  }

  const moment = getMoment(view, hour, getTime(sol, site, hour));
  const isEarthShown = view.sun.altitude < DARK_ALTITUDE && view.earth.altitude > 2;
  const earth = isEarthShown ? projectLook(view.earth, camera, width, height) : null;

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(isUnavailable && !isLive) || undefined}
        // 夜視時白天的天空太亮，要調暗；天色愈暗調得愈少，才看得到星星
        style={{ "--sky-light": 0.5 + getNight(view.sun.altitude) / 2 } as CSSProperties}
        className="absolute inset-0 in-[.night]:brightness-(--sky-light)"
      />
      {isLive && (
        <>
          {earth &&
            earth.y > 0 &&
            earth.y < height - 40 &&
            Math.abs(earth.x / width - 0.5) < 0.45 && (
              <span
                aria-hidden
                style={{ left: earth.x, top: earth.y + 10 }}
                className="absolute -translate-x-1/2 text-sm font-bold whitespace-nowrap text-[#eef2ff] [text-shadow:0_0_4px_#000,0_0_4px_#000]"
              >
                {t("sunset.earth")}
              </span>
            )}
          <div
            {...handlers}
            role="application"
            aria-label={t("sunset.label")}
            tabIndex={0}
            // 天空可能很亮也可能很暗，焦點框用黑白兩圈
            className="absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-[#fff] select-none focus-visible:shadow-[inset_0_0_0_4px_#000] focus-visible:outline-2 active:cursor-grabbing"
          />
          {createPortal(
            <div>
              <SolControls
                hour={hour}
                times={times}
                isPlaying={playback.isPlaying}
                time={moment.time}
                onPlay={() => {
                  showStage();
                  playback.togglePlay();
                }}
                onJump={(next) => {
                  showStage();
                  playback.jumpTo(next);
                }}
                onHour={playback.moveTo}
              />
              <MomentText text={moment} isPlaying={playback.isMoving} />
            </div>,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );
}
