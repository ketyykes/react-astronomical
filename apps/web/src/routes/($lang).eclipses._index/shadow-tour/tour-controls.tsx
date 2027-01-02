import { Button } from "@react-astronomical/ui/components/button";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { RangeSlider } from "@/components/range-slider";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { formatDuration } from "@/lib/eclipse-format";
import { formatFullDate } from "@/lib/format-time";

import type { TotalEclipse } from "./tour-scene";

const SLIDER_STEPS = 200;
const BUTTON_STYLE = "h-11 rounded-sm px-4 text-base";

export interface TourControlsProps {
  eclipses: TotalEclipse[];
  index: number;
  progress: number;
  isPlaying: boolean;
  // 會接著播下一次
  isContinuous?: boolean;
  // 這一刻的時刻與月影的速度
  status: string;
  // 只用來預留高度
  isSpacer?: boolean;
  onPlay?: () => void;
  onStep?: (by: 1 | -1) => void;
  onPick?: (index: number) => void;
  onProgress?: (progress: number) => void;
}

/** 前後換一次、播放、選單、滑桿，以及所選那一次的日期、地點與專頁連結 */
export function TourControls({
  eclipses,
  index,
  progress,
  isPlaying,
  isContinuous = false,
  status,
  isSpacer = false,
  onPlay,
  onStep,
  onPick,
  onProgress,
}: TourControlsProps) {
  const { t } = useTranslation("eclipses");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  // 與專頁的標題一致，以世界時的日期表示
  const getDate = ({ elements }: TotalEclipse) =>
    formatFullDate(new Date(elements.peak), locale, "UTC");
  const getPlaceText = ({ place, longest }: TotalEclipse) =>
    t("tour.longest", { place, duration: formatDuration(t, "solar", longest.durationSeconds) });
  // 預留高度時把每一次疊在一起，取最高的
  const shown = isSpacer ? eclipses : [eclipses[index]];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => onStep?.(-1)} className={BUTTON_STYLE}>
          {t("tour.previous")}
        </Button>
        <Button variant="outline" onClick={() => onStep?.(1)} className={BUTTON_STYLE}>
          {t("tour.next")}
        </Button>
        {/* 兩種文字疊在一起，按下後寬度不變 */}
        <Button
          variant="outline"
          onClick={onPlay}
          className={`grid *:[grid-area:1/1] ${BUTTON_STYLE}`}
        >
          <span className={isPlaying ? "invisible" : undefined}>{t("tour.play")}</span>
          <span className={isPlaying ? undefined : "invisible"}>{t("tour.pause")}</span>
        </Button>
        <span className="relative max-w-full min-w-[min(14rem,100%)]">
          <select
            value={index}
            onChange={(event) => onPick?.(Number(event.currentTarget.value))}
            aria-label={t("tour.pick")}
            autoComplete="off"
            className="h-11 w-full appearance-none rounded-sm border border-input bg-background pr-10 pl-3 text-base text-foreground outline-ring focus-visible:outline-2 focus-visible:outline-offset-2 [&_option]:bg-background [&_option]:text-foreground"
          >
            {eclipses.map((eclipse, option) => (
              <option key={eclipse.slug} value={option}>
                {getDate(eclipse)}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        </span>
      </div>
      <div className="mt-2">
        <RangeSlider
          min={0}
          max={SLIDER_STEPS}
          value={Math.round(progress * SLIDER_STEPS)}
          onChange={({ currentTarget }) => onProgress?.(currentTarget.valueAsNumber / SLIDER_STEPS)}
          autoComplete="off"
          aria-label={t("tour.slider")}
          aria-valuetext={status}
        />
      </div>
      <div aria-live={isContinuous ? "off" : "polite"} className="mt-2">
        <div className="grid grid-cols-1 text-2xl font-bold tabular-nums *:[grid-area:1/1] sm:text-3xl">
          {shown.map((eclipse) => (
            <p key={eclipse.slug}>{getDate(eclipse)}</p>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1]">
          {shown.map((eclipse) => (
            <p key={eclipse.slug}>{getPlaceText(eclipse)}</p>
          ))}
        </div>
      </div>
      <p className="leading-relaxed text-pretty tabular-nums">{status}</p>
      <div className="mt-2 grid grid-cols-1 justify-items-start *:[grid-area:1/1]">
        {shown.map((eclipse) => (
          <Link
            key={eclipse.slug}
            to={getCityPath(`/eclipses/${eclipse.slug}`)}
            className="inline-block py-2.5 underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {t("tour.link", { date: getDate(eclipse) })}
          </Link>
        ))}
      </div>
    </div>
  );
}
