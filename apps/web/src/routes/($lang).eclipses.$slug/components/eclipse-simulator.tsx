import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { Pause, Play } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { SourceLink } from "@/components/source-link";
import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLocale } from "@/hooks/use-locale";
import type {
  EclipseSimulation,
  SimulationEventKey,
} from "@/lib/astronomy/eclipse-simulation.server";
import type { City } from "@/lib/cities";
import { getPercent } from "@/lib/eclipse-format";
import { formatDate, formatTime, toWholeMinute } from "@/lib/format-time";

import { getPlaceName } from "../eclipse-text";
import { advance, getMoment, isAnnular, type SimulationPhase } from "../simulation-moment";
import { useLiveEclipse } from "../use-live-eclipse";
import { HALF_VIEW, SimulationStage } from "./simulation-stage";

/** 食相模擬：拖曳時間或播放，看遮蔽的過程；一開始停在食甚 */
export function EclipseSimulator({
  simulation,
  city,
}: {
  simulation: EclipseSimulation;
  city: City;
}) {
  const { t } = useTranslation(["eclipses", "cities"]);
  const { locale } = useLocale();
  const titleId = useId();
  const sliderRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // null 表示還沒操作過，畫面停在食甚，按播放時從頭開始
  const [position, setPosition] = useState<number | null>(null);
  const [isStarted, setIsStarted] = useState(false);

  const { type, viewpoint, location, frames, events, peakIndex } = simulation;
  const last = frames.length - 1;
  const current = position ?? peakIndex;
  const isPlaying = isStarted && current < last;
  const moment = getMoment(simulation, current);
  const cityName = t(`cities:${city.id}`);
  const { isLive } = useLiveEclipse(stageRef, {
    simulation,
    position: current,
    isPlaying,
    halfView: HALF_VIEW,
  });

  // hydrate 之前滑桿可能已經被移動，讓畫面跟上
  useEffect(() => {
    const value = sliderRef.current?.valueAsNumber;
    if (value !== undefined && value !== peakIndex) {
      setPosition(value);
    }
  }, [peakIndex]);

  useAnimationFrame(isPlaying, (elapsed) => {
    setPosition((value) => advance(simulation, value ?? 0, elapsed, isLive));
  });

  // 手動選擇的時刻一律對齊影格
  function moveTo(index: number) {
    setIsStarted(false);
    setPosition(Math.round(index));
  }

  function togglePlay() {
    if (isPlaying) {
      moveTo(current);
      return;
    }
    if (position === null || position === last) {
      setPosition(0);
    }
    setIsStarted(true);
  }

  function getPhaseName(phase: SimulationPhase): string {
    switch (phase) {
      case "before":
      case "penumbral":
      case "partial":
      case "total":
      case "annular":
      case "after":
        return t(`detail.simulation.phases.${phase}`);
      default:
        return getEventName(phase);
    }
  }

  function getEventName(key: SimulationEventKey): string {
    if (isAnnular(simulation) && (key === "totalBegin" || key === "totalEnd")) {
      return t(`detail.ring.${key}`);
    }
    return t(`detail.simulation.events.${key}`);
  }

  function getNote(): string {
    const place = getPlaceName(t, location);
    const view =
      viewpoint === "city"
        ? t("detail.simulation.view.city", { city: cityName })
        : t(`detail.simulation.view.${type}Greatest`, { city: cityName, place });
    // 英文句子之間需要空格，中文不用
    return [view, t(`detail.simulation.outline.${type}`)].join(locale === "en" ? " " : "");
  }

  // 日冕只在太陽完全被遮住時才畫出來
  const hasTotality = type === "solar" && frames.some(({ coverage }) => coverage === 1);
  const hasStaticNote = type === "lunar" || hasTotality;
  let liveNote: "total" | "partial" | "lunar" | "lunarPartial" | "penumbral" = hasTotality
    ? "total"
    : "partial";
  if (type === "lunar") {
    liveNote = "lunarPartial";
    if (events.some(({ key }) => key === "totalBegin")) liveNote = "lunar";
    if (events.some(({ key }) => key === "penumbralBegin")) liveNote = "penumbral";
  }

  const time = formatTime(toWholeMinute(moment.time), locale, city.timeZone);
  const percent = moment.coverage === 0 ? 0 : getPercent(moment.coverage);
  const altitude = Math.round(moment.altitude);
  const valueText = t(`detail.simulation.value.${type}`, {
    time,
    percent,
    altitude:
      moment.altitude < 0
        ? t("detail.phases.belowHorizon")
        : t("detail.simulation.altitude", { altitude }),
  });

  return (
    <section aria-labelledby={titleId} className="space-y-6 border-t pt-8">
      <div className="grid grid-cols-1 gap-x-12 gap-y-3 lg:grid-cols-[5fr_7fr]">
        <h2 id={titleId} className="text-2xl font-bold">
          {t(`detail.simulation.title.${type}`)}
        </h2>
        <p className="max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground lg:pt-1">
          {getNote()}
        </p>
      </div>
      <SimulationStage
        simulation={simulation}
        moment={moment}
        stageRef={stageRef}
        isLive={isLive}
        label={t("detail.simulation.label", {
          phase: getPhaseName(moment.phase),
          value: valueText,
        })}
      />
      {/* 兩種說明疊在一起，換成即時畫面時版面不動 */}
      <div
        className={cn(
          "grid max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground *:[grid-area:1/1]",
          !hasStaticNote && "not-effects:hidden print:hidden",
        )}
      >
        {hasStaticNote && (
          <p className={cn(isLive && "invisible print:visible")}>
            {t(`detail.simulation.illustrative.${type}`)}
          </p>
        )}
        <p data-md-skip className={cn("print:hidden", !isLive && "invisible")}>
          <Trans
            t={t}
            i18nKey={`detail.simulation.live.${liveNote}`}
            components={{ kit: <SourceLink href="https://svs.gsfc.nasa.gov/4720" /> }}
          />
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-4 sm:gap-x-12">
        {/* 換日時日期長度會變，固定寬度避免旁邊的讀數移動 */}
        <div className="sm:min-w-44">
          <p className="text-sm text-muted-foreground">
            {t("detail.phases.cityTime", { city: cityName })}
          </p>
          <time dateTime={moment.time.toISOString()} className="tabular-nums">
            <span className="text-4xl leading-tight font-bold">{time}</span>{" "}
            <span className="text-sm whitespace-nowrap text-muted-foreground">
              {formatDate(moment.time, locale, city.timeZone, "short")}
            </span>
          </time>
        </div>
        <dl className="order-last grid w-full grid-cols-3 gap-x-4 tabular-nums sm:order-0 sm:w-auto sm:grid-cols-[8rem_6rem_8rem]">
          {[
            [t("detail.phases.phase"), getPhaseName(moment.phase)],
            [t(`detail.simulation.coverage.${type}`), `${percent}%`],
            [
              t(`detail.phases.altitude.${type}`),
              moment.altitude < 0 ? t("detail.phases.belowHorizon") : `${altitude}°`,
            ],
          ].map(([name, value]) => (
            <div key={name}>
              <dt className="text-sm text-muted-foreground">{name}</dt>
              <dd className="mt-1 text-lg">{value}</dd>
            </div>
          ))}
        </dl>
        <Button
          variant="outline"
          onClick={togglePlay}
          className="ml-auto h-11 min-w-28 gap-2 rounded-sm text-base noscript:hidden"
        >
          {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
          {t(isPlaying ? "detail.simulation.pause" : "detail.simulation.play")}
        </Button>
      </div>
      <div className="noscript:hidden">
        <RangeSlider
          ref={sliderRef}
          min={0}
          max={last}
          step={isPlaying ? "any" : 1}
          value={current}
          onChange={(event) => moveTo(event.currentTarget.valueAsNumber)}
          autoComplete="off"
          aria-label={t("detail.simulation.slider")}
          aria-valuetext={valueText}
        />
        {/* 全食的幾個時刻很接近，以引線連到平均排列的按鈕 */}
        <svg
          aria-hidden
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          className="-mt-3 h-7 w-full overflow-visible stroke-border"
        >
          {events.map(({ key, index }, order) => {
            const x = (index / last) * 100;
            return (
              <path
                key={key}
                d={`M${x} -3V1L${((order + 0.5) / events.length) * 100} 10`}
                vectorEffect="non-scaling-stroke"
                className={cn("fill-none", current === index && "stroke-foreground")}
              />
            );
          })}
        </svg>
        <ul
          className="grid"
          style={{ gridTemplateColumns: `repeat(${events.length}, minmax(0, 1fr))` }}
        >
          {events.map(({ key, index }) => (
            <li key={key}>
              <button
                type="button"
                onClick={() => moveTo(index)}
                aria-current={current === index ? "step" : undefined}
                className={cn(
                  "min-h-11 w-full cursor-pointer py-1 text-xs outline-ring sm:text-sm hover:text-foreground focus-visible:outline-2",
                  current !== index && "text-muted-foreground",
                )}
              >
                <span className={cn("block", current === index && "font-bold")}>
                  {getEventName(key)}
                </span>{" "}
                <span className="tabular-nums">
                  {formatTime(toWholeMinute(frames[index].time), locale, city.timeZone)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
