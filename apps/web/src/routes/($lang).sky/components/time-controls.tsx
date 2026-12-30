import { Button } from "@react-astronomical/ui/components/button";
import { Pause, Play } from "lucide-react";
import { memo, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";
import type { SkyFrame } from "@/lib/astronomy/sky-frame";
import { SKY_TIME_STEP } from "@/lib/astronomy/sky-time";
import type { City } from "@/lib/cities";
import { formatDate, formatTime } from "@/lib/format-time";

import type { SkyTime } from "../use-sky-time";
import { LightBand } from "./light-band";

const HOUR = 3_600_000;
const LABEL_INTERVAL = 6;

const Band = memo(LightBand);

/** 拖曳與播放一整天的時間，由當地正午到隔天正午 */
export function TimeControls({
  frame,
  skyTime,
  city,
  onPrepare,
  hasFailed,
}: {
  frame: SkyFrame;
  skyTime: SkyTime;
  city: City;
  // 快要拖曳了，先下載恆星資料
  onPrepare: () => void;
  // 恆星資料下載失敗，星圖停在原本的時刻
  hasFailed: boolean;
}) {
  const { t } = useTranslation("sky-chart");
  const { locale } = useLocale();
  const sliderRef = useRef<HTMLInputElement>(null);
  const { time, last, isPlaying, moveTo, togglePlay } = skyTime;
  const { start, end } = frame;
  // 滑桿每格 5 分鐘，會自己對齊到最近的一格
  const steps = Math.round((Math.min(time, last) - start) / SKY_TIME_STEP);
  const position = start + steps * SKY_TIME_STEP;

  // hydrate 之前滑桿可能已經改變，讓畫面跟上
  useEffect(() => {
    const value = sliderRef.current!.valueAsNumber;
    if (value !== position) moveTo(value);
    // 只在載入時檢查一次
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hours = [];
  for (let hour = Math.ceil(start / HOUR) * HOUR; hour <= end; hour += HOUR) {
    const text = formatTime(new Date(hour), locale, city.timeZone);
    if (Number(text.slice(0, 2)) % LABEL_INTERVAL === 0) {
      hours.push({ hour, text, percent: ((hour - start) / (end - start)) * 100 });
    }
  }
  const moment = new Date(time);

  return (
    <div className="space-y-1 noscript:hidden print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <time
          dateTime={moment.toISOString()}
          className="text-2xl font-bold whitespace-nowrap tabular-nums"
        >
          {formatDate(moment, locale, city.timeZone, "short")}{" "}
          {formatTime(moment, locale, city.timeZone)}
        </time>
        <Button
          variant="outline"
          onClick={togglePlay}
          onPointerEnter={onPrepare}
          className="h-11 min-w-28 gap-2 rounded-sm text-base"
        >
          {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
          {t(isPlaying ? "controls.pause" : "controls.play")}
        </Button>
      </div>
      <RangeSlider
        ref={sliderRef}
        min={start}
        // 終點的正午屬於下一天
        max={end - SKY_TIME_STEP}
        step={SKY_TIME_STEP}
        value={position}
        onChange={(event) => moveTo(event.currentTarget.valueAsNumber)}
        onPointerEnter={onPrepare}
        onFocus={onPrepare}
        autoComplete="off"
        aria-label={t("controls.slider")}
        aria-valuetext={`${formatDate(moment, locale, city.timeZone)} ${formatTime(moment, locale, city.timeZone)}`}
      />
      <Band frame={frame} />
      <div aria-hidden className="relative h-5 text-xs text-muted-foreground tabular-nums">
        {hours.map(({ hour, text, percent }) => (
          <span
            key={hour}
            className="absolute"
            // 兩端的文字靠齊邊緣，才不會超出畫面
            style={{ left: `${percent}%`, transform: `translateX(-${percent}%)` }}
          >
            {text}
          </span>
        ))}
      </div>
      <p role="status" className="text-sm text-pretty">
        {hasFailed && t("controls.failed")}
      </p>
    </div>
  );
}
