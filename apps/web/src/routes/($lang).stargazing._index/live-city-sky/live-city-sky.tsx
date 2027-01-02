import { Button } from "@react-astronomical/ui/components/button";
import { Pause, Play } from "lucide-react";
import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";

import { LEVELS } from "../light-levels";
import { BRIGHTEST, DARKEST, getNearestLevel, getStarCount } from "./city-scene";
import { Skyline } from "./skyline";
import { useLiveCitySky } from "./use-live-city-sky";

export interface LiveCitySkyProps {
  controlsRef: RefObject<HTMLElement | null>;
}

/** 蓋在靜態圖上、由市區變到深山的星空；控制項放進 controlsRef。程式較大，頁面載入完才下載 */
export default function LiveCitySky({ controlsRef }: LiveCitySkyProps) {
  const { t } = useTranslation("light-pollution");
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const live = useLiveCitySky(stageRef);
  const faintest = Math.round(live.faintest * 10) / 10;
  const level = getNearestLevel(faintest);
  const isBetween = Math.abs(level.faintest - faintest) > 0.05;
  const place = t(`levels.${level.id}.name`);
  const name = isBetween ? t("near", { place }) : place;
  const stars = t("stars", {
    stars: Number(getStarCount(faintest).toPrecision(2)).toLocaleString(locale),
  });

  return (
    <>
      <div
        ref={stageRef}
        data-unavailable={(live.isUnavailable && !live.isLive) || undefined}
        className="absolute inset-0"
      />
      {live.isLive && (
        <>
          <Skyline faintest={live.faintest} />
          {createPortal(
            <div className="tabular-nums">
              <p>
                <span className="mr-3 text-3xl font-bold max-[20rem]:text-2xl">{stars}</span>
                {name}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:flex">
                <Button
                  variant="outline"
                  onClick={live.togglePlay}
                  className="h-11 sm:min-w-28 gap-2 rounded-sm px-4 text-base max-sm:col-span-full"
                >
                  {live.isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
                  {t(live.isPlaying ? "pause" : "play")}
                </Button>
                {LEVELS.map(({ id, faintest: target }) => (
                  <Button
                    key={id}
                    variant="outline"
                    onClick={() => live.jumpTo(target)}
                    aria-pressed={level.id === id && !isBetween}
                    className="h-11 rounded-sm text-base max-sm:px-0 sm:px-4 aria-pressed:border-foreground aria-pressed:font-bold"
                  >
                    {t(`levels.${id}.name`)}
                  </Button>
                ))}
              </div>
              <div className="mt-2">
                <RangeSlider
                  min={BRIGHTEST}
                  max={DARKEST}
                  step={0.1}
                  value={faintest}
                  onChange={(event) => live.moveTo(event.currentTarget.valueAsNumber)}
                  autoComplete="off"
                  aria-label={t("slider")}
                  aria-valuetext={`${name} ${stars}`}
                />
              </div>
            </div>,
            controlsRef.current!,
          )}
        </>
      )}
    </>
  );
}
