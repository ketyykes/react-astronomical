import { Button } from "@react-astronomical/ui/components/button";
import { Pause, Play } from "lucide-react";
import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import type { SunDay } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";

import { getDayStops, getMinuteTime, getPhase, getShownAltitude } from "./day-scene";
import { useLiveDay } from "./use-live-day";

const DAY_MINUTES = 1440;

export interface LiveDayProps {
  day: SunDay;
  city: City;
  controlsRef: RefObject<HTMLElement | null>;
}

/** 蓋在靜態圖上的天空；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveDay({ day, city, controlsRef }: LiveDayProps) {
  const { t } = useTranslation("sun");
  const stageRef = useRef<HTMLDivElement>(null);
  const { isLive, minute, isPlaying, moveTo, jumpTo, togglePlay } = useLiveDay(stageRef, day, city);

  const shown = Math.floor(minute);
  const clock = [Math.floor(shown / 60), shown % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
  const altitude = getShownAltitude(getMinuteTime(minute, day, city.timeZone), city);
  const light = t(altitude >= 0 ? "sky.above" : "sky.below", {
    phase: t(`sky.phases.${getPhase(minute, day, city.timeZone)}`),
    altitude: Math.abs(altitude).toFixed(1),
  });

  return (
    <>
      <div ref={stageRef} className="absolute inset-0" />
      {isLive &&
        createPortal(
          <div className="tabular-nums">
            <div className="flex h-11 items-center justify-between gap-4">
              <p className="text-3xl font-bold max-[20rem]:text-2xl">{clock}</p>
              <Button
                variant="outline"
                onClick={togglePlay}
                className="h-11 min-w-28 gap-2 rounded-sm text-base max-[20rem]:min-w-0"
              >
                {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
                {t(isPlaying ? "sky.pause" : "sky.play")}
              </Button>
            </div>
            {/* 依最長的內容預留行數，播放時下方才不會跳動 */}
            <p className="mt-1 min-h-5 text-sm max-[24rem]:[&:lang(en)]:min-h-10 max-[20rem]:min-h-10">
              {light}
            </p>
            <div className="mt-3 flex gap-2 max-[20rem]:grid max-[20rem]:grid-cols-3">
              {getDayStops(day, city.timeZone).map((stop) => (
                <Button
                  key={stop.name}
                  variant="outline"
                  onClick={() => jumpTo(stop.minute)}
                  className="h-11 min-w-0 flex-1 rounded-sm px-0 sm:max-w-28 sm:text-base"
                >
                  {t(`sky.stops.${stop.name}`)}
                </Button>
              ))}
            </div>
            <div className="mt-2">
              <RangeSlider
                min={0}
                // 和下方的時間帶對齊；午夜屬於隔天
                max={DAY_MINUTES}
                value={shown}
                onChange={(event) =>
                  moveTo(Math.min(DAY_MINUTES - 1, event.currentTarget.valueAsNumber))
                }
                autoComplete="off"
                aria-label={t("sky.label")}
                aria-valuetext={`${clock} ${light}`}
              />
            </div>
          </div>,
          controlsRef.current!,
        )}
    </>
  );
}
