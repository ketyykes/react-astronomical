import { Button } from "@react-astronomical/ui/components/button";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";

import { END, getRide, STAGES, type StageId, START } from "./ride-flight";
import { useRideTexts } from "./use-ride-texts";

interface RideControlsProps {
  // 起飛後幾秒
  time: number;
  isPlaying: boolean;
  onPlay?: () => void;
  onTime?: (time: number) => void;
  onStage?: (stage: StageId) => void;
}

/** 目前的時刻與高度、播放、時刻的滑桿，以及五個階段的按鈕 */
export function RideControls({ time, isPlaying, onPlay, onTime, onStage }: RideControlsProps) {
  const { t } = useTranslation("launches");
  const { getTimeText, getAltitudeText, getSpeedText, getDistanceText, getPhaseText } =
    useRideTexts();
  const ride = getRide(time);
  const timeText = getTimeText(time);
  const altitude = getAltitudeText(ride);

  return (
    <div>
      <p className="text-2xl font-bold text-pretty tabular-nums sm:text-3xl">{timeText}</p>
      <p className="mt-1">{getPhaseText(time)}</p>
      <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(6.5rem,100%),1fr))] gap-x-6 gap-y-3 sm:max-w-xl">
        {[
          [t("ride.altitude"), altitude],
          [t("ride.speed"), getSpeedText(ride)],
          [t("ride.distance"), getDistanceText(ride)],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-lg font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex items-center gap-4">
        <Button
          variant="outline"
          onClick={onPlay}
          className="h-11 min-w-24 rounded-sm px-5 text-base"
        >
          {t(isPlaying ? "ride.pause" : "ride.play")}
        </Button>
        <div className="min-w-0 flex-1">
          <RangeSlider
            value={time}
            min={START}
            max={END}
            step={1}
            onChange={(event) => onTime?.(event.currentTarget.valueAsNumber)}
            autoComplete="off"
            aria-label={t("ride.slider")}
            aria-valuetext={`${timeText} ${t("ride.altitude")} ${altitude}`}
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {STAGES.map(({ id }) => (
          <Button
            key={id}
            variant="outline"
            onClick={() => onStage?.(id)}
            className="h-11 rounded-sm px-4 text-base max-[24rem]:px-3"
          >
            {t(`ride.stages.${id}.name`)}
          </Button>
        ))}
      </div>
    </div>
  );
}
