import { Button } from "@react-astronomical/ui/components/button";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Form, useSearchParams } from "react-router";

import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";
import { FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/astronomy/solar-system";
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
  const dateId = useId();
  const sliderRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const [searchParams] = useSearchParams();
  // 輸入到一半的日期，直接寫回欄位會打斷輸入；day 是輸入時圖上的日期，之後由別處改變時就不再使用
  const [draft, setDraft] = useState<{ value: string; day: number } | null>(null);
  const { today, day, first, last, isPlaying, moveTo, togglePlay } = selection;
  const date = toDate(day);
  const otherParams = [...searchParams].filter(([name]) => name !== "date");

  // hydrate 之前滑桿或日期欄位可能已經改變，讓畫面跟上
  useEffect(() => {
    const sliderDay = sliderRef.current!.valueAsNumber;
    const fieldDate = fieldRef.current!.value;
    if (sliderDay !== day) {
      moveTo(sliderDay);
    } else if (fieldDate !== date && isSelectableDate(fieldDate)) {
      moveTo(toDay(fieldDate));
    }
    // 只在載入時檢查一次
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changeDate(value: string) {
    if (!isSelectableDate(value)) {
      // 播放中先停下來，否則日期一變，輸入到一半的內容就被蓋掉
      moveTo(day);
      setDraft({ value, day });
      return;
    }
    setDraft(null);
    moveTo(toDay(value));
  }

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
      <div className="flex items-center justify-between gap-2 sm:gap-4">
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
      <Form method="get" preventScrollReset className="mt-4">
        {otherParams.map(([name, value]) => (
          <input key={`${name}=${value}`} type="hidden" name={name} value={value} />
        ))}
        <label htmlFor={dateId} className="text-sm text-muted-foreground">
          {t("controls.date")}
        </label>
        {/* 最窄的手機放不下時，「今天」換到下一行，日期才不會被月曆圖示蓋住 */}
        <div className="mt-2 flex flex-wrap gap-2">
          <div className="flex min-w-0 grow basis-60">
            <Button
              variant="outline"
              aria-label={t("controls.previous")}
              disabled={date === FIRST_DATE}
              onClick={() => moveTo(day - 1)}
              className={`${BUTTON_CLASS} w-11 rounded-r-none noscript:hidden`}
            >
              <ChevronLeft aria-hidden />
            </Button>
            <input
              ref={fieldRef}
              id={dateId}
              name="date"
              type="date"
              min={FIRST_DATE}
              max={LAST_DATE}
              required
              value={draft?.day === day ? draft.value : date}
              onChange={(event) => changeDate(event.currentTarget.value)}
              onBlur={() => setDraft(null)}
              className="h-11 min-w-0 flex-1 rounded-none border border-input bg-background px-3 text-base outline-none focus-visible:z-10 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 -mx-px"
            />
            <Button
              variant="outline"
              aria-label={t("controls.next")}
              disabled={date === LAST_DATE}
              onClick={() => moveTo(day + 1)}
              className={`${BUTTON_CLASS} w-11 rounded-l-none noscript:hidden`}
            >
              <ChevronRight aria-hidden />
            </Button>
          </div>
          <Button
            variant="outline"
            onClick={() => moveTo(today)}
            aria-current={day === today ? "date" : undefined}
            className={`${BUTTON_CLASS} px-4 max-[22.4rem]:w-full aria-[current=date]:border-foreground aria-[current=date]:font-bold noscript:hidden`}
          >
            {t("controls.today")}
          </Button>
          <noscript>
            <button
              type="submit"
              className="h-11 rounded-sm border border-input px-4 outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              {t("controls.submit")}
            </button>
          </noscript>
        </div>
      </Form>
    </section>
  );
}
