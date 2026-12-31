import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { Pause, Play } from "lucide-react";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";
import { addDays, LAST_DATE } from "@/lib/calendar-date";
import { formatDate } from "@/lib/format-time";

import { MONTH_NIGHTS, type MoonView } from "../moon-view";
import type { MoonMonth } from "../use-moon-month";

/** 播放從那天起的一個月，或拖曳滑桿看其中一晚；即時的月面出現前先留位置 */
export function MoonPlayer({
  month,
  date,
  views,
  isPending,
  onSelect,
}: {
  month: MoonMonth;
  date: string;
  views: MoonView[];
  // 正在換到另一天；這時的選擇會被新的月份取代，因此先停用
  isPending: boolean;
  onSelect: (date: string) => void;
}) {
  const { t } = useTranslation("moon");
  const { locale } = useLocale();
  const { night, isPlaying } = month;
  const shownDate = addDays(date, night);
  const caption = t("month.night", {
    date: formatDate(new Date(shownDate), locale, "UTC"),
    percent: views[night].percent,
  });

  return (
    <section
      data-md-skip
      aria-label={t("month.title")}
      className={cn(
        "relative mt-6 print:hidden",
        !month.isUnavailable && "not-effects:hidden",
        !month.isLive && "invisible",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-lg font-bold tabular-nums">{caption}</p>
        <Button
          variant="outline"
          onClick={month.togglePlay}
          disabled={isPending}
          className="h-11 max-w-full min-w-36 gap-2 rounded-sm text-base"
        >
          {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
          {t(isPlaying ? "month.pause" : "month.play")}
        </Button>
      </div>
      <RangeSlider
        min={0}
        max={MONTH_NIGHTS}
        step={1}
        value={night}
        disabled={isPending}
        onChange={(event) => month.moveTo(event.currentTarget.valueAsNumber)}
        autoComplete="off"
        aria-label={t("month.slider")}
        aria-valuetext={caption}
      />
      <div className="flex flex-wrap items-start justify-between gap-x-8">
        <p className="grow basis-72 py-2 text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("month.hint")}
        </p>
        <button
          type="button"
          onClick={() => onSelect(shownDate)}
          className={cn(
            "inline-flex min-h-11 cursor-pointer items-center underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2",
            (night === 0 || isPlaying || shownDate > LAST_DATE) && "invisible",
          )}
        >
          {t("month.open")}
        </button>
      </div>
    </section>
  );
}
