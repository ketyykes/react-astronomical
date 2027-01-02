import { Button } from "@react-astronomical/ui/components/button";
import { Pause, Play } from "lucide-react";
import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useElementSize } from "@/hooks/use-element-size";
import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import { formatDate, formatTime, toWholeMinute } from "@/lib/format-time";

import { formatKm, joinChineseUnit, PAGE_TIME_ZONES } from "../asteroid-format";
import {
  GEOSTATIONARY_RADIUS,
  getApophisPosition,
  getCamera,
  getFlyby,
  getMoonPosition,
  isBehindEarth,
  project,
  SPAN_MINUTES,
  type Vector,
} from "./flyby-scene";
import { useLiveFlyby } from "./use-live-flyby";

const STOPS = { before: -180, closest: 0, after: 180 };

export interface LiveFlybyProps {
  controlsRef: RefObject<HTMLElement | null>;
}

/** 同步衛星的圓圈上離鏡頭最近的位置（公里），在畫面上是圓圈的最下方 */
function getNearestOnRing([x, y]: Vector): Vector {
  const scale = GEOSTATIONARY_RADIUS / Math.hypot(x, y);
  return [x * scale, y * scale, 0];
}

/** 蓋在靜態圖上的掠過畫面；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveFlyby({ controlsRef }: LiveFlybyProps) {
  const { t } = useTranslation("asteroids");
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const size = useElementSize(stageRef);
  const live = useLiveFlyby(stageRef);
  const handlers = useTurnDrag(live.turnBy);
  const { mode, minutes, time } = live;

  const date = toWholeMinute(time);
  const timeZone = PAGE_TIME_ZONES[locale];
  const clock = formatTime(date, locale, timeZone);
  const { height, speed, isInsideOrbit } = getFlyby(time);
  const facts = joinChineseUnit(
    t(isInsideOrbit ? "flyby.factsInside" : "flyby.facts", {
      height: formatKm(height, locale),
      speed: speed.toFixed(1),
    }),
  );
  const zone = t("flyby.zone", { date: formatDate(date, locale, timeZone, "short") });

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(live.isUnavailable && !live.isLive) || undefined}
        className="absolute inset-0"
      />
      {live.isLive && (
        <>
          {getLabels()}
          <div
            {...handlers}
            role="application"
            aria-label={t("flyby.label")}
            tabIndex={0}
            className="absolute inset-x-0.5 inset-y-[10%] cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
          />
          {createPortal(
            <div className="tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <p className="text-sm">
                  <span className="mr-2 text-3xl font-bold max-[20rem]:text-2xl">{clock}</span>
                  {zone}
                </p>
                <div className="flex gap-2 max-sm:w-full max-[20rem]:flex-wrap">
                  {(["ride", "far"] as const).map((view) => (
                    <Button
                      key={view}
                      variant="outline"
                      onClick={() => live.changeMode(view)}
                      aria-pressed={mode === view}
                      className="h-11 rounded-sm px-4 text-base max-sm:flex-1 aria-pressed:border-foreground aria-pressed:font-bold"
                    >
                      {t(`flyby.views.${view}`)}
                    </Button>
                  ))}
                </div>
              </div>
              {/* 依最長的內容預留行數，播放時下方才不會跳動 */}
              <p className="mt-3 min-h-[2lh] max-[17rem]:min-h-[3lh] max-[24rem]:[&:lang(en)]:min-h-[3lh] max-[17rem]:[&:lang(en)]:min-h-[5lh] lg:min-h-[1lh]">
                {facts}
              </p>
              <div className="mt-3 grid grid-cols-4 gap-2 max-[22.5rem]:grid-cols-2 sm:flex">
                <Button
                  variant="outline"
                  onClick={live.togglePlay}
                  className="h-11 gap-2 rounded-sm text-base max-sm:px-0 sm:min-w-28 sm:px-4"
                >
                  {live.isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
                  {t(live.isPlaying ? "flyby.pause" : "flyby.play")}
                </Button>
                {(["before", "closest", "after"] as const).map((stop) => (
                  <Button
                    key={stop}
                    variant="outline"
                    onClick={() => live.jumpTo(STOPS[stop])}
                    className="h-11 rounded-sm text-base max-sm:px-0 sm:px-4"
                  >
                    {t(`flyby.stops.${stop}`)}
                  </Button>
                ))}
              </div>
              <div className="mt-2">
                <RangeSlider
                  min={-SPAN_MINUTES}
                  max={SPAN_MINUTES}
                  value={Math.round(minutes)}
                  onChange={(event) => live.moveTo(event.currentTarget.valueAsNumber)}
                  autoComplete="off"
                  aria-label={t("flyby.slider")}
                  aria-valuetext={`${zone} ${clock} ${facts}`}
                />
              </div>
            </div>,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );

  /** 從遠處看時標示阿波菲斯與同步衛星的高度；跟著飛時標示月球 */
  function getLabels() {
    const aspect = size.width / size.height;
    const camera = getCamera(mode, time, live.turn, aspect);
    const labels: { name: string; at: Vector }[] =
      mode === "far"
        ? [
            { name: t("flyby.apophis"), at: getApophisPosition(time) },
            { name: t("flyby.orbit"), at: getNearestOnRing(camera.position) },
          ]
        : [{ name: t("flyby.moon"), at: getMoonPosition(time) }];
    return labels.map(({ name, at }) => {
      const spot = project(at, camera, aspect);
      if (!spot || isBehindEarth(at, camera)) return null;
      if (Math.abs(spot.x) > 0.95 || Math.abs(spot.y) > 0.85) return null;
      return (
        <span
          key={name}
          style={{
            left: `${50 + spot.x * 50}%`,
            top: `${50 - spot.y * 50}%`,
            // 靠近左右邊緣時往中間偏，文字才不會被切掉
            translate: `${-50 - 50 * spot.x ** 3}%`,
          }}
          className="absolute mt-2 bg-background/70 px-1.5 text-sm font-medium whitespace-nowrap"
        >
          {name}
        </span>
      );
    });
  }
}
