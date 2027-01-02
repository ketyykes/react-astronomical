import { Button } from "@react-astronomical/ui/components/button";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import type { PlanetId } from "@/lib/astronomy/planets.server";

import { LOOK_DAYS, PLANET_IDS } from "./planet-looks";

/** 播放、日期的滑桿，以及跳到某顆行星看起來最大的那一天 */
export function LineupControls({
  date,
  day,
  peaks,
  isPlaying,
  onPlay,
  onDay,
  onJump,
}: {
  // 那一天的日期，已經排版成文字
  date: string;
  day: number;
  // 各行星最大的是第幾天；不明顯的沒有列
  peaks: Partial<Record<PlanetId, number>>;
  isPlaying: boolean;
  onPlay?: () => void;
  onDay?: (day: number) => void;
  onJump?: (day: number) => void;
}) {
  const { t } = useTranslation("planets");
  const jumps = [
    { key: "start", label: t("lineup.start"), to: 0 },
    ...PLANET_IDS.filter((id) => peaks[id] !== undefined).map((id) => ({
      key: id,
      label: t("lineup.peak", { planet: t(`names.${id}`) }),
      to: peaks[id]!,
    })),
  ];

  return (
    <div>
      <p className="text-2xl font-bold tabular-nums sm:text-3xl">{date}</p>
      <div className="mt-3 flex items-center gap-4">
        <Button
          variant="outline"
          onClick={onPlay}
          className="h-11 min-w-24 rounded-sm px-5 text-base"
        >
          {t(isPlaying ? "lineup.pause" : "lineup.play")}
        </Button>
        <div className="min-w-0 flex-1">
          <RangeSlider
            value={day}
            min={0}
            max={LOOK_DAYS}
            step={1}
            onChange={(event) => onDay?.(event.target.valueAsNumber)}
            aria-label={t("lineup.slider")}
            aria-valuetext={date}
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {jumps.map(({ key, label, to }) => (
          <Button
            key={key}
            variant="outline"
            onClick={() => onJump?.(to)}
            aria-pressed={Math.round(day) === to}
            className="h-auto min-h-11 rounded-sm px-4 py-2 text-base whitespace-normal aria-pressed:border-foreground aria-pressed:font-bold"
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}
