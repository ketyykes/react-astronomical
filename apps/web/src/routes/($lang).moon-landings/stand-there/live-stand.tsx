import { type CSSProperties, type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { MomentText } from "@/components/moment-text";
import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useElementSize } from "@/hooks/use-element-size";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { usePlayback } from "@/hooks/use-playback";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { LandingMission } from "@/lib/landings/landing-page.server";
import { getFocal, projectLook } from "@/lib/live-surface/camera";
import type { Look } from "@/lib/live-surface/view";

import { StandControls } from "./stand-controls";
import type { StandRenderer } from "./stand-renderer";
import { getStandView, getTime, HILL_HEIGHT, LUNAR_DAY_DAYS, type LunarDay } from "./stand-scene";
import { useStandCamera } from "./use-stand-camera";
import { useStandText } from "./use-stand-text";

// 播放時一秒走一天；看地球時放慢到這個比例，才看得出地球自轉
const NEAR_RATE = 1 / 6;
// 從月球看到的地球半徑約幾度
const EARTH_RADIUS = 0.95;
const STAGE_STYLE = {
  maskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)",
};

export interface LiveStandProps {
  controlsRef: RefObject<HTMLElement | null>;
  site: LandingMission;
  day: LunarDay;
  isFar: boolean;
}

/** 站在月面上的立體畫面，蓋在靜態的圖上；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveStand({ controlsRef, site, day, isFar }: LiveStandProps) {
  const { t } = useTranslation("moon-landings");
  const getText = useStandText();
  const stageRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(stageRef);
  const playback = usePlayback({
    start: 0,
    end: LUNAR_DAY_DAYS,
    opening: 0,
    openingEnd: 0,
    getRate: () => 1,
  });
  const days = playback.value;
  const view = getStandView(day, site, days);
  const time = getTime(day, days);
  const { camera, canSeeEarth, isNear, isZooming, advance, lookAt, turnBy } = useStandCamera(
    site,
    view,
  );
  const handlers = useTurnDrag(turnBy);
  const isMoving = isZooming || playback.isMoving;
  const drawnRef = useRef("");
  const wanted = [site.id, days, camera.azimuth, camera.altitude, camera.field].join();

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createStandRenderer } = await import("./stand-renderer");
      return createStandRenderer(canvas, isForced);
    },
    isBusy: () => isMoving || drawnRef.current !== wanted,
    draw(renderer: StandRenderer) {
      drawnRef.current = wanted;
      renderer.draw({ view, camera, time: time.getTime() });
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時時刻仍要前進
  useAnimationFrame(isLive && isMoving, (elapsed) => {
    const box = stageRef.current?.getBoundingClientRect();
    // 捲到看得到一半才退後
    if (!box || box.bottom <= 0 || box.top + box.height / 2 >= window.innerHeight) return;
    advance(elapsed);
    playback.advance(isNear ? elapsed * NEAR_RATE : elapsed);
  });

  /** 控制項在畫面下方，舞台完全捲出去時先捲回來 */
  function showStage() {
    if (stageRef.current!.getBoundingClientRect().bottom > 0) return;
    stageRef.current!.scrollIntoView({ block: "nearest" });
  }

  const text = getText(view, time, isFar);

  return (
    <>
      <div
        ref={stageRef}
        // 夜視時把白天的月面調暗，才不會刺眼
        style={
          { ...STAGE_STYLE, "--ground-light": view.sun.altitude > 0 ? 0.6 : 1 } as CSSProperties
        }
        data-unavailable={(isUnavailable && !isLive) || undefined}
        className="absolute inset-0 in-[.night]:brightness-(--ground-light)"
      />
      {isLive && (
        <>
          {getLabel("earth", view.earth, EARTH_RADIUS)}
          {!isSunBesideEarth() && getLabel("sun", view.sun, 0)}
          <div
            {...handlers}
            role="application"
            aria-label={t("stand.label")}
            tabIndex={0}
            className="absolute inset-x-0.5 inset-y-[10%] cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
          />
          {createPortal(
            <div>
              <StandControls
                days={days}
                isPlaying={playback.isPlaying}
                isNear={isFar ? null : isNear}
                canSeeEarth={canSeeEarth}
                time={text.time}
                onLook={(next) => {
                  showStage();
                  lookAt(next);
                }}
                onPlay={() => {
                  showStage();
                  playback.togglePlay();
                }}
                onDays={playback.moveTo}
              />
              <MomentText text={text} isPlaying={playback.isMoving} />
            </div>,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );

  /** 太陽和地球靠得很近時只寫地球，名稱才不會疊在一起 */
  function isSunBesideEarth() {
    const [earth, sun] = [view.earth, view.sun].map((look) =>
      projectLook(look, camera, width, height),
    );
    if (!earth || !sun || view.earth.altitude < HILL_HEIGHT) return false;
    return Math.abs(earth.x - sun.x) < 48 && Math.abs(earth.y - sun.y) < 32;
  }

  /** 名稱標在天體下方；被地平線、畫面邊緣蓋住或拉近到看得清楚時不標 */
  function getLabel(id: "earth" | "sun", look: Look, radius: number) {
    const spot = look.altitude > HILL_HEIGHT && projectLook(look, camera, width, height);
    if (!spot || camera.field < 15) return null;
    const isInside =
      Math.abs(spot.x / width - 0.5) < 0.45 && spot.y > height * 0.1 && spot.y < height * 0.85;
    if (!isInside) return null;
    const size = getFocal(camera.field, height) * Math.tan((radius * Math.PI) / 180);
    return (
      <span
        aria-hidden
        style={{ left: spot.x, top: spot.y + size + 8 }}
        className="absolute -translate-x-1/2 text-sm font-bold whitespace-nowrap [text-shadow:0_0_4px_var(--background),0_0_4px_var(--background)]"
      >
        {t(`stand.${id}`)}
      </span>
    );
  }
}
