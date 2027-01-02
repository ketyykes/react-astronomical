import { Button } from "@react-astronomical/ui/components/button";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import type { StreetId } from "@/lib/astronomy/street-sunsets";

import { END, START, type StreetDayKind } from "./street-scene";

export interface StreetControlsProps {
  // 日期、時刻與太陽的位置，已經排版成文字
  time: string;
  state: string;
  minutes: number;
  isPlaying: boolean;
  days: { kind: StreetDayKind; label: string }[];
  kind: StreetDayKind;
  streets: StreetId[];
  street: StreetId;
  onPlay?: () => void;
  onMinutes?: (minutes: number) => void;
  onDay?: (kind: StreetDayKind) => void;
  onStreet?: (street: StreetId) => void;
}

/** 播放、時刻的滑桿、換日期與換街道 */
export function StreetControls({
  time,
  state,
  minutes,
  isPlaying,
  days,
  kind,
  streets,
  street,
  onPlay,
  onMinutes,
  onDay,
  onStreet,
}: StreetControlsProps) {
  const { t } = useTranslation("street-sunsets");

  return (
    <div>
      <p className="text-2xl font-bold text-pretty tabular-nums sm:text-3xl">{time}</p>
      <p className="mt-1 leading-relaxed text-pretty tabular-nums">{state}</p>
      <div className="mt-3 flex items-center gap-4">
        <Button
          variant="outline"
          onClick={onPlay}
          className="h-11 min-w-24 rounded-sm px-5 text-base"
        >
          {t(isPlaying ? "view.pause" : "view.play")}
        </Button>
        <div className="min-w-0 flex-1">
          <RangeSlider
            value={minutes}
            min={START}
            max={END}
            step={1}
            onChange={(event) => onMinutes?.(event.currentTarget.valueAsNumber)}
            autoComplete="off"
            aria-label={t("view.slider")}
            aria-valuetext={`${time} ${state}`}
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {days.map((day) => (
          <Button
            key={day.kind}
            variant="outline"
            onClick={() => onDay?.(day.kind)}
            aria-pressed={day.kind === kind}
            className="h-11 rounded-sm px-4 text-base tabular-nums aria-pressed:border-foreground aria-pressed:font-bold max-[24rem]:px-3"
          >
            {day.label}
          </Button>
        ))}
      </div>
      <label className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-muted-foreground">{t("view.street")}</span>
        <span className="relative max-w-full min-w-[min(16rem,100%)]">
          <select
            value={street}
            onChange={(event) => onStreet?.(event.currentTarget.value as StreetId)}
            className="h-11 w-full appearance-none rounded-sm border border-input bg-background pr-10 pl-3 text-base text-foreground outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 [&_option]:bg-background [&_option]:text-foreground"
          >
            {streets.map((id) => (
              <option key={id} value={id}>
                {t("view.option", {
                  name: t(`streets.${id}.name`),
                  place: t(`streets.${id}.place`),
                })}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        </span>
      </label>
    </div>
  );
}
