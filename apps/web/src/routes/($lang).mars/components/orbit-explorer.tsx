import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { Pause, Play } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLocale } from "@/hooks/use-locale";
import { SPEED_OF_LIGHT_KM_S } from "@/lib/astronomy/constants";
import { getOrbitPositions, type OrbitPoint, type OrbitSample } from "@/lib/astronomy/mars";
import type { LaunchWindow, MarsOpposition } from "@/lib/astronomy/mars.server";
import { formatFullDate, formatMonth, getFormatter } from "@/lib/format-time";

import { getTransferPath } from "../transfer-orbit";
import { formatDistance, formatLightTime } from "./format-mars";
import { OrbitMap } from "./orbit-map";

const DAY = 86_400_000;
// 播放全程的時間
const PLAY_DURATION = 15_000;
// 太靠近右端的年份會超出滑桿
const MAX_YEAR_PERCENT = 92;

export interface OrbitData {
  now: Date;
  samples: OrbitSample[];
  earthPath: OrbitPoint[];
  marsPath: OrbitPoint[];
}

/** 兩個時刻相差幾個世界時日期 */
function getUtcDays(from: Date, to: Date): number {
  return Math.floor(to.getTime() / DAY) - Math.floor(from.getTime() / DAY);
}

/** 地球與火星的軌道圖：拖曳日期或播放，看兩顆行星的位置與距離；一開始停在今天 */
export function OrbitExplorer({
  orbit: { now, samples, earthPath, marsPath },
  currentDistanceKm,
  oppositions,
  nextWindow,
}: {
  orbit: OrbitData;
  currentDistanceKm: number;
  oppositions: MarsOpposition[];
  nextWindow: LaunchWindow;
}) {
  const { t } = useTranslation("mars");
  const { locale } = useLocale();
  const titleId = useId();
  const sliderRef = useRef<HTMLInputElement>(null);
  // 今天起算的天數，播放時可以有小數
  const [position, setPosition] = useState(0);
  const [isStarted, setIsStarted] = useState(false);

  // 樣本從今天 00:00 開始，最後一天只有開頭，因此不納入
  const last = getUtcDays(now, new Date(samples[samples.length - 1].time)) - 1;
  const isPlaying = isStarted && position < last;
  const day = Math.floor(position);
  const getTime = (days: number) => new Date(now.getTime() + days * DAY);
  const date = getTime(day);
  const positions = getOrbitPositions(samples, getTime(position).getTime());
  const { earth, mars } = positions;
  // 內插的距離是近似值；起點改用此刻的精確值，才會與頁面開頭的數字相同
  const distanceKm = position === 0 ? currentDistanceKm : positions.distanceKm;

  const windowDay = getUtcDays(now, nextWindow.date);
  const isInFlight = day >= windowDay && day <= getUtcDays(now, nextWindow.arrival);
  const transferPath = useMemo(
    () => getTransferPath(nextWindow.earth, nextWindow.mars),
    [nextWindow],
  );

  // hydrate 之前滑桿可能已經被移動，讓畫面跟上
  useEffect(() => {
    setPosition(sliderRef.current?.valueAsNumber ?? 0);
  }, []);

  useAnimationFrame(isPlaying, (elapsed) => {
    setPosition((value) => Math.min(last, value + (elapsed / PLAY_DURATION) * last));
  });

  // 手動選擇的日期一律對齊整天
  function moveTo(days: number) {
    setIsStarted(false);
    setPosition(Math.floor(days));
  }

  function togglePlay() {
    if (isPlaying) {
      moveTo(position);
      return;
    }
    if (position === last) {
      setPosition(0);
    }
    setIsStarted(true);
  }

  const distance = formatDistance(t, distanceKm, locale);
  const fullDate = formatFullDate(date, locale, "UTC");
  const shortDateFormatter = getFormatter(locale, {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  // 載入的火星衝遠超過滑桿範圍，一定找得到
  const daysToOpposition = oppositions
    .map(({ time }) => getUtcDays(now, time) - day)
    .find((days) => days >= 0)!;

  // 會合週期約 26 個月，兩個日期通常都在範圍內
  const shortcuts = [
    { key: "today", day: 0, text: undefined },
    {
      key: "opposition",
      day: getUtcDays(now, oppositions[0].time),
      text: shortDateFormatter.format(oppositions[0].time),
    },
    // 窗口是理想估計，只寫到年月
    { key: "window", day: windowDay, text: formatMonth(nextWindow.date, locale, "UTC") },
  ] as const;

  const years = [];
  for (let year = now.getUTCFullYear() + 1; year <= getTime(last).getUTCFullYear(); year++) {
    years.push({ year, percent: (getUtcDays(now, new Date(Date.UTC(year, 0))) / last) * 100 });
  }

  return (
    <section aria-labelledby={titleId} className="space-y-6 border-t pt-8">
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr]">
        <div>
          <h2 id={titleId} className="text-2xl font-bold">
            {t("orbit.title")}
          </h2>
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground lg:max-w-xs">
            {t("orbit.note")}
          </p>
        </div>
        <figure className="@container mx-auto w-full max-w-120 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <OrbitMap
            earth={earth}
            mars={mars}
            earthPath={earthPath}
            marsPath={marsPath}
            transferPath={isInFlight ? transferPath : undefined}
            distance={distance}
            label={t("orbit.label", { date: fullDate, distance })}
          />
          <figcaption className="mt-3 text-center text-sm text-balance text-muted-foreground">
            {t("orbit.legend")}
          </figcaption>
        </figure>
        <div className="space-y-4 tabular-nums lg:self-end">
          <div className="flex items-center justify-between gap-4">
            <time
              dateTime={date.toISOString().slice(0, 10)}
              className="text-2xl font-bold sm:text-3xl"
            >
              {shortDateFormatter.format(date)}
            </time>
            <Button
              variant="outline"
              onClick={togglePlay}
              className="h-11 min-w-28 gap-2 rounded-sm text-base noscript:hidden"
            >
              {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
              {t(isPlaying ? "orbit.pause" : "orbit.play")}
            </Button>
          </div>
          <dl className="border-t">
            {[
              [t("orbit.distance"), distance],
              [t("orbit.signal"), formatLightTime(t, distanceKm / SPEED_OF_LIGHT_KM_S)],
              [
                t("orbit.shortcuts.opposition"),
                daysToOpposition === 0
                  ? t("orbit.sameDay")
                  : new Intl.RelativeTimeFormat(locale).format(daysToOpposition, "day"),
              ],
            ].map(([name, value]) => (
              <div key={name} className="flex items-baseline justify-between gap-4 border-b py-2">
                <dt className="text-sm text-muted-foreground">{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="noscript:hidden">
        <RangeSlider
          ref={sliderRef}
          min={0}
          max={last}
          step={isPlaying ? "any" : 1}
          value={position}
          onChange={(event) => moveTo(event.currentTarget.valueAsNumber)}
          autoComplete="off"
          aria-label={t("orbit.slider")}
          aria-valuetext={t("orbit.value", { date: fullDate, distance })}
        />
        <div aria-hidden className="relative h-6 text-xs text-muted-foreground tabular-nums">
          {years
            .filter(({ percent }) => percent <= MAX_YEAR_PERCENT)
            .map(({ year, percent }) => (
              <span
                key={year}
                className="absolute top-0 border-l border-foreground/40 pl-1.5"
                style={{ left: `${percent}%` }}
              >
                {year}
              </span>
            ))}
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-2 sm:flex sm:gap-3">
          {shortcuts
            .filter((shortcut) => shortcut.day <= last)
            .map((shortcut) => (
              <li key={shortcut.key}>
                <button
                  type="button"
                  onClick={() => moveTo(shortcut.day)}
                  aria-current={position === shortcut.day ? "true" : undefined}
                  className={cn(
                    "h-full min-h-11 w-full cursor-pointer rounded-sm border px-1 py-2 text-[0.8125rem] text-balance outline-ring sm:px-4 sm:text-sm hover:bg-secondary focus-visible:outline-2",
                    position === shortcut.day && "border-foreground",
                  )}
                >
                  <span className={cn("block", position === shortcut.day && "font-bold")}>
                    {t(`orbit.shortcuts.${shortcut.key}`)}
                  </span>{" "}
                  <span className="text-xs text-muted-foreground tabular-nums min-[22rem]:whitespace-nowrap">
                    {shortcut.text}
                  </span>
                </button>
              </li>
            ))}
        </ul>
        <p role="status" className="mt-4 max-w-prose leading-relaxed text-pretty empty:mt-0">
          {isInFlight && t("orbit.transfer", { days: nextWindow.flightDays })}
        </p>
      </div>
    </section>
  );
}
