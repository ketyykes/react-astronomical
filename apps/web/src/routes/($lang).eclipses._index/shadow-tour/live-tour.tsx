import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useElementSize } from "@/hooks/use-element-size";
import { useLiveCanvas } from "@/hooks/use-live-canvas";
import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { City } from "@/lib/cities";
import { formatDate, formatTime, toWholeMinute } from "@/lib/format-time";
import { getDirection } from "@/lib/webgl/globe-view";
import { projectToScreen } from "@/lib/webgl/space-painter";

import { TourControls } from "./tour-controls";
import type { TourRenderer } from "./tour-renderer";
import { getCamera, getHours, getShadowSpeed, type TotalEclipse } from "./tour-scene";
import { useStatusText } from "./use-status-text";
import { useTour } from "./use-tour";

const HOUR = 3_600_000;
const DEGREE = Math.PI / 180;
// 拖曳一個像素轉動的弧度
const DRAG_SCALE = 0.006;
const STAGE_STYLE = {
  maskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)",
};

export interface LiveTourProps {
  controlsRef: RefObject<HTMLElement | null>;
  eclipses: TotalEclipse[];
  city: City;
}

/** 蓋在世界地圖上的立體地球；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveTour({ controlsRef, eclipses, city }: LiveTourProps) {
  const { t } = useTranslation("eclipses");
  const { locale } = useLocale();
  const getStatus = useStatusText(city);
  const stageRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(stageRef);
  const tour = useTour(eclipses);
  const { view, index, progress } = tour;
  const isMoving = tour.isPlaying || tour.isFlying;
  const drawnRef = useRef("");
  const wanted = [view.index, view.hours, view.level, ...view.pose.ahead, view.pose.tilt].join();
  const handlers = useTurnDrag(
    (yaw, pitch) => tour.turnBy({ heading: -yaw / DEGREE, tilt: -pitch / DEGREE }),
    () => DRAG_SCALE,
  );

  const { isLive, isUnavailable } = useLiveCanvas(stageRef, {
    className: "absolute inset-0 size-full animate-in fade-in duration-1000",
    async create(canvas, isForced) {
      const { createTourRenderer } = await import("./tour-renderer");
      return createTourRenderer(canvas, eclipses, isForced);
    },
    isBusy: () => isMoving || drawnRef.current !== wanted,
    draw(renderer: TourRenderer) {
      drawnRef.current = wanted;
      renderer.draw(view);
    },
  });

  // 不放在繪圖裡：控制項可能比畫面高，畫面捲出去時影子仍要前進
  useAnimationFrame(isLive && isMoving, (elapsed) => {
    const box = stageRef.current?.getBoundingClientRect();
    // 捲到看得到一半才開始播放
    if (!box || box.bottom <= 0 || box.top + box.height / 2 >= window.innerHeight) return;
    tour.advance(elapsed);
  });

  /** 控制項在畫面下方，舞台完全捲出去時先捲回來 */
  function showStage() {
    if (stageRef.current!.getBoundingClientRect().bottom > 0) return;
    stageRef.current!.scrollIntoView({ block: "nearest" });
  }

  const eclipse = eclipses[index];
  const hours = getHours(eclipse, progress);
  const moment = toWholeMinute(Date.parse(eclipse.elements.peak) + hours * HOUR);

  return (
    <>
      <div
        ref={stageRef}
        style={STAGE_STYLE}
        data-unavailable={(isUnavailable && !isLive) || undefined}
        className="absolute inset-0"
      />
      {isLive && (
        <>
          {!tour.isFlying && getLongestLabel()}
          <div
            {...handlers}
            role="application"
            aria-label={t("tour.label")}
            tabIndex={0}
            className="absolute inset-x-0.5 inset-y-[10%] cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
          />
          {createPortal(
            <TourControls
              eclipses={eclipses}
              index={index}
              progress={progress}
              isPlaying={tour.isPlaying}
              isContinuous={tour.isContinuous}
              status={getStatus(
                `${formatDate(moment, locale, city.timeZone)} ${formatTime(moment, locale, city.timeZone)}`,
                getShadowSpeed(eclipse.elements, hours),
              )}
              onPlay={() => {
                showStage();
                tour.togglePlay();
              }}
              onStep={(by) => {
                showStage();
                tour.step(by);
              }}
              onPick={(next) => {
                showStage();
                tour.pick(next);
              }}
              onProgress={tour.moveTo}
            />,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );

  /** 全食最久的地點；在地球背面或畫面邊緣時不標 */
  function getLongestLabel() {
    const aspect = width / height;
    const camera = getCamera(view.pose, aspect);
    const place = getDirection(eclipse.longest);
    const facing = place.reduce(
      (sum, value, axis) => sum + value * (camera.position[axis] - value),
      0,
    );
    const spot = facing > 0.1 ? projectToScreen(place, camera, aspect) : null;
    if (!spot || Math.abs(spot.x) > 0.85 || Math.abs(spot.y) > 0.75) return null;
    return (
      <div
        aria-hidden
        style={{ left: `${(0.5 + spot.x / 2) * 100}%`, top: `${(0.5 - spot.y / 2) * 100}%` }}
        className="absolute"
      >
        <span className="absolute size-3 -translate-1/2 rounded-full border-2 border-foreground" />
        <span className="absolute top-3 -translate-x-1/2 bg-background/70 px-1.5 text-sm font-medium whitespace-nowrap">
          {t("tour.mark")}
        </span>
      </div>
    );
  }
}
