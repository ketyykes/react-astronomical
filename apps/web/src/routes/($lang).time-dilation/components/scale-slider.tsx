import { cn } from "@react-astronomical/ui/lib/utils";
import { useEffect, useRef } from "react";
import { Link } from "react-router";

import { RangeSlider } from "@/components/range-slider";

import type { SliderScale } from "../slider-scale";

/** 非線性刻度的滑桿；刻度同時是連結，沒有 JavaScript 時用來選擇條件 */
export function ScaleSlider({
  label,
  ticksLabel,
  scale,
  value,
  valueText,
  onChange,
  ticks,
}: {
  label: string;
  ticksLabel: string;
  scale: SliderScale;
  value: number;
  valueText: string;
  onChange: (value: number) => void;
  ticks: { value: number; label: string; search: string }[];
}) {
  const ref = useRef<HTMLInputElement>(null);
  const position = scale.getPosition(value);
  const getPercent = (tick: number) =>
    ((scale.getPosition(tick) - scale.min) / (scale.max - scale.min)) * 100;

  // hydrate 之前滑桿可能已經被移動，讓畫面跟上；只在掛載時檢查一次
  useEffect(() => {
    const moved = ref.current?.valueAsNumber;
    if (moved !== undefined && moved !== position) {
      onChange(scale.getValue(moved));
    }
  }, []);

  return (
    <div className="mt-2">
      <div className="noscript:hidden">
        <RangeSlider
          ref={ref}
          min={scale.min}
          max={scale.max}
          value={position}
          onChange={(event) => onChange(scale.getValue(event.currentTarget.valueAsNumber))}
          autoComplete="off"
          aria-label={label}
          aria-valuetext={valueText}
        />
      </div>
      <ul aria-label={ticksLabel} className="relative -mt-2 h-11 text-xs tabular-nums sm:text-sm">
        {ticks.map((tick) => {
          const percent = getPercent(tick.value);

          return (
            <li
              key={tick.value}
              className={cn(
                "absolute top-0",
                // 兩端的文字往內靠，才不會超出版面
                percent > 0 && percent < 100 && "-translate-x-1/2",
                percent === 100 && "-translate-x-full",
              )}
              style={{ left: `${percent}%` }}
            >
              <Link
                to={{ search: tick.search }}
                replace
                preventScrollReset
                aria-current={tick.value === value ? "true" : undefined}
                className={cn(
                  "flex h-11 min-w-6 flex-col text-muted-foreground outline-ring before:h-2 before:border-l before:border-foreground/50 hover:text-foreground focus-visible:outline-2 aria-[current=true]:font-bold aria-[current=true]:text-foreground",
                  percent > 0 && percent < 100 && "items-center",
                  percent === 100 && "items-end",
                )}
              >
                {tick.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
