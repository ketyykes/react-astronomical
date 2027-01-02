import { Button } from "@react-astronomical/ui/components/button";
import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { DestinationId } from "@/lib/physics/time-dilation";

import { formatFactor, formatSpeed } from "../dilation-format";
import { useLiveWindow } from "./use-live-window";
import { getForwardShift, getShownAngle, placeForward } from "./window-scene";

const SPEEDS = [0, 0.5, 0.9, 0.99, 0.999];
// 到這個速度，後方只剩幾顆星看得見
const FADING_SPEED = 0.85;

export interface LiveWindowProps {
  trip: DestinationId;
  beta: number;
  controlsRef: RefObject<HTMLElement | null>;
}

/** 蓋在靜態圖上、可以轉頭的星空；控制項與說明放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveWindow({ trip, beta, controlsRef }: LiveWindowProps) {
  const { t } = useTranslation("time-dilation");
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const live = useLiveWindow(stageRef, trip, beta);
  const handlers = useTurnDrag(live.turn);
  const target = placeForward(live.view);

  function getCaption(): string[] {
    const { beta: speed, view } = live;
    if (speed === 0) return [t("window.resting"), t("window.restingCone")];
    const flying = t("window.flying", {
      // 加速途中只取到看得出變化的位數
      speed: formatSpeed(
        speed === live.targetBeta ? speed : Number(speed.toFixed(speed > 0.9989 ? 6 : 3)),
        locale,
      ),
      destination: t(`destinations.${trip}.route`),
    });
    const shift = getForwardShift(speed);
    if (Math.abs(view.yaw) > 90) {
      const left = new Intl.NumberFormat(locale, { maximumSignificantDigits: 3 }).format(1 / shift);
      return [flying, t(speed < FADING_SPEED ? "window.backSlow" : "window.back", { shift: left })];
    }
    const angle = Math.round(getShownAngle(90, speed));
    return [
      flying,
      t("window.cone", {
        angle: angle < 1 ? t("window.underOne") : t("window.degrees", { angle }),
        shift: formatFactor(shift, locale),
      }),
    ];
  }

  return (
    <>
      <div ref={stageRef} className="absolute inset-0" />
      {live.isLive && (
        <>
          {target && (
            <span
              style={{ left: `calc(50% + ${target.x}cqh)`, top: `calc(50% + ${target.y}cqh)` }}
              className="absolute size-10 -translate-1/2 rounded-full border-2 border-foreground outline-3 outline-background/60"
            >
              <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 bg-background/70 px-1.5 text-sm font-medium whitespace-nowrap">
                {t(`destinations.${trip}.name`)}
              </span>
            </span>
          )}
          <div
            {...handlers}
            role="application"
            aria-label={t("window.label")}
            tabIndex={0}
            className="absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
          />
          {createPortal(
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <div
                  role="group"
                  aria-label={t("window.speeds")}
                  className="flex gap-2 max-sm:w-full max-[20rem]:grid max-[20rem]:grid-cols-3"
                >
                  {SPEEDS.map((speed) => (
                    <Button
                      key={speed}
                      variant="outline"
                      onClick={() => live.changeSpeed(speed)}
                      aria-pressed={live.targetBeta === speed}
                      className="h-11 rounded-sm px-0 text-base max-sm:flex-1 max-[24rem]:text-sm sm:w-20 aria-pressed:border-foreground aria-pressed:font-bold"
                    >
                      {speed === 0 ? t("window.rest") : formatSpeed(speed, locale)}
                    </Button>
                  ))}
                </div>
                <div className="flex gap-2 max-sm:w-full max-[20rem]:flex-wrap">
                  {(["ahead", "behind"] as const).map((side) => (
                    <Button
                      key={side}
                      variant="outline"
                      onClick={side === "ahead" ? live.lookAhead : live.lookBehind}
                      className="h-11 rounded-sm px-4 text-base max-sm:flex-1"
                    >
                      {t(`window.${side}`)}
                    </Button>
                  ))}
                </div>
              </div>
              <p className="tabular-nums">
                {[...getCaption(), t("window.hint")].join(locale === "en" ? " " : "")}
              </p>
            </div>,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );
}
