import { Button } from "@react-astronomical/ui/components/button";
import { Pause, Play } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";

import { DateField } from "@/components/date-field";
import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";
import { FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";
import { formatFullDate, getFormatter } from "@/lib/format-time";

import { getNoon, toDate, toDay } from "../solar-system-date";
import type { SelectedDay } from "../use-selected-day";

// 太靠近右端的年份會超出滑桿
const MAX_YEAR_PERCENT = 92;
const BUTTON_CLASS = "h-11 rounded-sm text-base";

/** 選擇日期：播放、滑桿、前後一天、日期欄位與回到今天；沒有 JavaScript 時以表單送出日期 */
export function DateControls({ selection }: { selection: SelectedDay }) {
  const { t } = useTranslation("solar-system");
  const { locale } = useLocale();
  const titleId = useId();
  const sliderRef = useRef<HTMLInputElement>(null);
  const { today, day, first, last, isPlaying, moveTo, togglePlay } = selection;
  const date = toDate(day);

  // hydrate 之前滑桿可能已經改變，讓畫面跟上；日期欄位由 DateField 處理
  useEffect(() => {
    const sliderDay = sliderRef.current!.valueAsNumber;
    if (sliderDay !== day) moveTo(sliderDay);
    // 只在載入時檢查一次
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const years = [];
  for (let year = getNoon(first).getUTCFullYear() + 1; toDay(`${year}-01-01`) <= last; year++) {
    const percent = ((toDay(`${year}-01-01`) - first) / (last - first)) * 100;
    if (percent <= MAX_YEAR_PERCENT) {
      years.push({ year, percent });
    }
  }

  return (
    <section aria-labelledby={titleId} className="tabular-nums">
      <h2 id={titleId} className="sr-only">
        {t("controls.label")}
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <time
          dateTime={date}
          className="text-2xl font-bold whitespace-nowrap max-[22.4rem]:text-xl sm:text-3xl"
        >
          {getFormatter(locale, {
            timeZone: "UTC",
            year: "numeric",
            month: "short",
            day: "numeric",
          }).format(getNoon(day))}
        </time>
        <Button
          variant="outline"
          onClick={togglePlay}
          className={`${BUTTON_CLASS} min-w-28 gap-2 noscript:hidden`}
        >
          {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
          {t(isPlaying ? "controls.pause" : "controls.play")}
        </Button>
      </div>
      <div className="mt-3 noscript:hidden">
        <RangeSlider
          ref={sliderRef}
          min={first}
          max={last}
          step={1}
          value={day}
          onChange={(event) => moveTo(event.currentTarget.valueAsNumber)}
          autoComplete="off"
          aria-label={t("controls.slider")}
          aria-valuetext={formatFullDate(getNoon(day), locale, "UTC")}
        />
        <div aria-hidden className="relative h-6 text-xs text-muted-foreground">
          {years.map(({ year, percent }) => (
            <span
              key={year}
              className="absolute top-0 border-l border-foreground/40 pl-1.5"
              style={{ left: `${percent}%` }}
            >
              {year}
            </span>
          ))}
        </div>
      </div>
      <DateField
        date={date}
        first={FIRST_DATE}
        last={LAST_DATE}
        current={toDate(today)}
        labels={{
          group: t("controls.label"),
          date: t("controls.date"),
          previous: t("controls.previous"),
          next: t("controls.next"),
          current: t("controls.today"),
          submit: t("controls.submit"),
        }}
        onChange={(value) => moveTo(toDay(value))}
        // 播放中先停下來，否則日期一變，輸入到一半的內容就被蓋掉
        onDraft={() => moveTo(day)}
        className="mt-4"
      />
    </section>
  );
}
