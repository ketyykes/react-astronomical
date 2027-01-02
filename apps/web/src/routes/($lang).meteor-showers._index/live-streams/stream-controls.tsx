import { Button } from "@react-astronomical/ui/components/button";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatFullDate } from "@/lib/format-time";

import type { ViewMode } from "./stream-scene";
import { getNearest, getRange, type StreamPeak } from "./stream-times";
import { useStreamText } from "./use-stream-text";

const DAY = 86_400_000;
const MODES: ViewMode[] = ["far", "earth"];

export interface StreamControlsProps {
  peaks: StreamPeak[];
  city: City;
  time: number;
  mode: ViewMode;
  isPlaying: boolean;
  // 要預留高度的說明文字；沒有給時寫出目前的狀態
  spaceFor?: string[];
  onPlay?: () => void;
  onTime?: (time: number) => void;
  onMode?: (mode: ViewMode) => void;
  onPeak?: (peak: StreamPeak) => void;
}

/** 日期、地球正穿過哪一條塵埃帶、播放、兩種視角與七場流星雨的按鈕 */
export function StreamControls({
  peaks,
  city,
  time,
  mode,
  isPlaying,
  spaceFor,
  onPlay,
  onTime,
  onMode,
  onPeak,
}: StreamControlsProps) {
  const { t } = useTranslation("meteors");
  const { locale } = useLocale();
  const { getStatusText } = useStreamText(peaks);
  const { start, end } = getRange(peaks);
  const date = formatFullDate(new Date(time), locale, city.timeZone);
  const status = getStatusText(time, mode);
  const nearest = getNearest(peaks, time);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-2xl font-bold tabular-nums sm:text-3xl">{date}</p>
        <div className="flex flex-wrap gap-2">
          {MODES.map((view) => (
            <Button
              key={view}
              variant="outline"
              onClick={() => onMode?.(view)}
              aria-pressed={mode === view}
              className="h-11 rounded-sm px-4 text-base aria-pressed:border-foreground aria-pressed:font-bold"
            >
              {t(`streams.views.${view}`)}
            </Button>
          ))}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1]">
        {(spaceFor ?? [status]).map((text) => (
          <p key={text}>{text}</p>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-4">
        <Button
          variant="outline"
          onClick={onPlay}
          className="h-11 min-w-24 rounded-sm px-5 text-base"
        >
          {t(isPlaying ? "streams.pause" : "streams.play")}
        </Button>
        <div className="min-w-0 flex-1">
          <RangeSlider
            min={0}
            max={Math.round((end - start) / DAY)}
            value={Math.round((time - start) / DAY)}
            onChange={({ currentTarget }) => onTime?.(start + currentTarget.valueAsNumber * DAY)}
            autoComplete="off"
            aria-label={t("streams.slider")}
            aria-valuetext={`${date} ${status}`}
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {peaks.map((peak) => (
          <Button
            key={peak.id}
            variant="outline"
            onClick={() => onPeak?.(peak)}
            aria-pressed={Math.abs(nearest.time - time) < DAY && nearest.id === peak.id}
            className="h-11 rounded-sm px-4 text-base max-[24rem]:px-3 aria-pressed:border-foreground aria-pressed:font-bold"
          >
            {t(`streams.showers.${peak.id}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}
