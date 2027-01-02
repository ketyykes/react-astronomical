import { Button } from "@react-astronomical/ui/components/button";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";

import type { SunTimes } from "./sol-scene";

// 滑桿一格是 5 分鐘
const STEP = 1 / 12;
const BUTTON_STYLE = "h-11 rounded-sm px-4 text-base";

export interface SolControlsProps {
  hour: number;
  times: SunTimes;
  isPlaying: boolean;
  time: string;
  onPlay?: () => void;
  onJump?: (hour: number) => void;
  onHour?: (hour: number) => void;
}

/** 播放、跳到日出、中午、日落與半夜，以及拖曳當地太陽時 */
export function SolControls({
  hour,
  times,
  isPlaying,
  time,
  onPlay,
  onJump,
  onHour,
}: SolControlsProps) {
  const { t } = useTranslation("mars-landings");
  const stops = [
    ["rise", times.rise],
    ["noon", 12],
    ["set", times.set],
    // 半夜在滑桿的兩端，跳到近的那一端
    ["midnight", hour < 12 ? 0 : 24],
  ] as const;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {/* 兩種文字疊在一起，按下後寬度不變 */}
        <Button
          variant="outline"
          onClick={onPlay}
          className={`grid *:[grid-area:1/1] ${BUTTON_STYLE}`}
        >
          <span className={isPlaying ? "invisible" : undefined}>{t("sunset.play")}</span>
          <span className={isPlaying ? undefined : "invisible"}>{t("sunset.pause")}</span>
        </Button>
        {stops.map(
          ([id, stop]) =>
            stop !== null && (
              <Button
                key={id}
                variant="outline"
                onClick={() => onJump?.(stop)}
                className={BUTTON_STYLE}
              >
                {t(`sunset.stops.${id}`)}
              </Button>
            ),
        )}
      </div>
      <div className="mt-2">
        <RangeSlider
          min={0}
          max={24}
          step={STEP}
          value={hour}
          onChange={({ currentTarget }) => onHour?.(currentTarget.valueAsNumber)}
          autoComplete="off"
          aria-label={t("sunset.slider")}
          aria-valuetext={time}
        />
      </div>
    </div>
  );
}
