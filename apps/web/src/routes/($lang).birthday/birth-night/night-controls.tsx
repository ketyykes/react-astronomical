import { Button } from "@react-astronomical/ui/components/button";
import { Pause, Play } from "lucide-react";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";
import type { BirthdayStarId } from "@/lib/astronomy/birthday-stars";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatTime } from "@/lib/format-time";
import type { ViewDirection } from "@/lib/live-sky/view-direction";

import type { BirthNight } from "./birth-night.server";
import type { Highlight } from "./night-scene";
import { useHighlightName } from "./use-highlight-name";

const MINUTE = 60_000;

export interface NightPlayback {
  isPlaying: boolean;
  togglePlay: () => void;
  moveTo: (time: number) => void;
  lookAtHighlight: (highlight: Highlight) => void;
}

/** 時刻、播放、轉向某個天體與滑桿。沒有 playback 時只用來預留高度 */
export function NightControls({
  night,
  starId,
  city,
  time,
  view,
  playback,
}: {
  night: BirthNight;
  starId: BirthdayStarId;
  city: City;
  time: number;
  view: ViewDirection;
  playback?: NightPlayback;
}) {
  const { t } = useTranslation(["birthday", "common"]);
  const { locale } = useLocale();
  const getName = useHighlightName(starId);
  const { start, end } = night.frame;
  const label = formatTime(new Date(time), locale, city.timeZone);

  return (
    <div className="tabular-nums">
      <p>
        <span className="mr-3 text-3xl font-bold">{label}</span>
        {t("night.facing", { direction: t(`common:directions.${getDirectionKey(view.azimuth)}`) })}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={playback?.togglePlay}
          className="h-11 min-w-28 gap-2 rounded-sm px-4 text-base"
        >
          {playback?.isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
          {t(playback?.isPlaying ? "night.pause" : "night.play")}
        </Button>
        {night.highlights.map((highlight) => (
          <Button
            key={highlight.id}
            variant="outline"
            onClick={() => playback?.lookAtHighlight(highlight)}
            className="h-11 rounded-sm px-4 text-base"
          >
            {getName(highlight.id)}
          </Button>
        ))}
      </div>
      <div className="mt-2">
        <RangeSlider
          min={0}
          max={Math.round((end - start) / MINUTE)}
          step={1}
          value={Math.round((time - start) / MINUTE)}
          onChange={(event) => playback?.moveTo(start + event.currentTarget.valueAsNumber * MINUTE)}
          autoComplete="off"
          aria-label={t("night.slider")}
          aria-valuetext={label}
        />
      </div>
    </div>
  );
}
