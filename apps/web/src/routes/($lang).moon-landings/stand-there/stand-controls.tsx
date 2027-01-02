import { Button } from "@react-astronomical/ui/components/button";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";

import { LUNAR_DAY_DAYS } from "./stand-scene";

// 滑桿一格是半小時
const STEP = 1 / 48;
const BUTTON_STYLE =
  "h-11 rounded-sm px-4 text-base aria-pressed:border-foreground aria-pressed:font-bold";

export interface StandControlsProps {
  days: number;
  isPlaying: boolean;
  // 背面看不到地球，沒有拉近的按鈕；null 時不顯示
  isNear: boolean | null;
  // 地球在地平線上才拉近得到
  canSeeEarth?: boolean;
  time: string;
  onLook?: (isNear: boolean) => void;
  onPlay?: () => void;
  onDays?: (days: number) => void;
}

/** 看四周或看地球、播放與拖曳時刻 */
export function StandControls({
  days,
  isPlaying,
  isNear,
  canSeeEarth = true,
  time,
  onLook,
  onPlay,
  onDays,
}: StandControlsProps) {
  const { t } = useTranslation("moon-landings");

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {isNear !== null && (
          <>
            <Button
              variant="outline"
              aria-pressed={!isNear}
              onClick={() => onLook?.(false)}
              className={BUTTON_STYLE}
            >
              {t("stand.wide")}
            </Button>
            <Button
              variant="outline"
              aria-pressed={isNear}
              disabled={!canSeeEarth}
              onClick={() => onLook?.(true)}
              className={BUTTON_STYLE}
            >
              {t("stand.near")}
            </Button>
          </>
        )}
        {/* 兩種文字疊在一起，按下後寬度不變 */}
        <Button
          variant="outline"
          onClick={onPlay}
          className={`grid *:[grid-area:1/1] ${BUTTON_STYLE}`}
        >
          <span className={isPlaying ? "invisible" : undefined}>{t("stand.play")}</span>
          <span className={isPlaying ? undefined : "invisible"}>{t("stand.pause")}</span>
        </Button>
      </div>
      <div className="mt-2">
        <RangeSlider
          min={0}
          max={LUNAR_DAY_DAYS}
          step={STEP}
          value={days}
          onChange={({ currentTarget }) => onDays?.(currentTarget.valueAsNumber)}
          autoComplete="off"
          aria-label={t("stand.slider")}
          aria-valuetext={time}
        />
      </div>
    </div>
  );
}
