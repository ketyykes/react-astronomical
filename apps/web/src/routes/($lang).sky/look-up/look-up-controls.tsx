import { Button } from "@react-astronomical/ui/components/button";
import { Pause, Play } from "lucide-react";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";
import type { SkyFrame } from "@/lib/astronomy/sky-frame";
import { SKY_TIME_STEP } from "@/lib/astronomy/sky-time";
import type { SkySide } from "@/lib/astronomy/sky-view";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

import type { SkyTime } from "../use-sky-time";

const SIDES: SkySide[] = ["e", "s", "w", "n", "overhead"];

/** 換方向、播放與拖曳時間；時刻和頁面上方共用 */
export function LookUpControls({
  frame,
  skyTime,
  city,
  onPrepare,
  onTurn,
}: {
  frame: SkyFrame;
  skyTime: SkyTime;
  city: City;
  // 快要拖曳了，先下載恆星資料
  onPrepare: () => void;
  onTurn: (side: SkySide) => void;
}) {
  const { t } = useTranslation("sky-chart");
  const { locale } = useLocale();
  const { time, last, isPlaying, moveTo, togglePlay } = skyTime;
  const moment = new Date(time);

  return (
    <div className="mt-4 noscript:hidden print:hidden">
      <div className="flex flex-wrap gap-2">
        {SIDES.map((side) => (
          <Button
            key={side}
            variant="outline"
            onClick={() => onTurn(side)}
            className="h-11 min-w-11 rounded-sm px-4 text-base"
          >
            {t(`lookUp.sides.${side}`)}
          </Button>
        ))}
        <Button
          variant="outline"
          onClick={togglePlay}
          className="h-11 min-w-36 gap-2 rounded-sm px-4 text-base"
        >
          {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
          {t(isPlaying ? "lookUp.stop" : "lookUp.spin")}
        </Button>
      </div>
      <div className="mt-2">
        <RangeSlider
          min={frame.start}
          max={frame.end - SKY_TIME_STEP}
          step={SKY_TIME_STEP}
          value={Math.min(time, last)}
          onChange={(event) => moveTo(event.currentTarget.valueAsNumber)}
          onPointerEnter={onPrepare}
          onFocus={onPrepare}
          autoComplete="off"
          aria-label={t("lookUp.slider")}
          aria-valuetext={`${formatDate(moment, locale, city.timeZone)} ${formatTime(moment, locale, city.timeZone)}`}
        />
      </div>
    </div>
  );
}
