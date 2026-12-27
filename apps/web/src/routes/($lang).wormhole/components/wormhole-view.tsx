import { Button } from "@react-astronomical/ui/components/button";
import { Pause, Play } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useAnimationFrame } from "@/hooks/use-animation-frame";
import { useLocale } from "@/hooks/use-locale";
import { formatNumber } from "@/lib/format-number";
import { getCriticalAngle } from "@/lib/physics/wormhole";

import {
  advance,
  getPosition,
  getSliderValue,
  isOtherSide,
  SLIDER_LIMIT,
  START_VIEW,
  turnView,
  type Motion,
  type Playback,
} from "../view-motion";
import { WormholeCanvas } from "./wormhole-canvas";

// 滑桿下方標示的距離，左右對稱
const TICKS = [1, 2, 4, 8];
// 距離小於此值時，說明改為身在喉部看到的樣子
const THROAT_DISTANCE = 0.25;

/** 蟲洞的模擬畫面：可以環顧、調整距離與穿越；靜態圖由伺服器輸出，不執行 JavaScript 也看得到 */
export function WormholeView() {
  const { t } = useTranslation("wormhole");
  const { locale } = useLocale();
  const hintId = useId();
  const sliderRef = useRef<HTMLInputElement>(null);
  // null 表示還不知道瀏覽器能不能顯示即時畫面
  const [isLive, setIsLive] = useState<boolean | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  // 同一次畫面更新可能既有拖曳又有自動移動，兩者放在一起更新才不會互相覆蓋
  const [{ view: currentView, motion }, setPlayback] = useState<Playback>({
    view: START_VIEW,
    motion: null,
  });
  const [isPaused, setIsPaused] = useState(false);

  const isPlaying = motion !== null && !isPaused;
  const isTraveling = motion?.kind === "travel" && !isPaused;
  // 只剩靜態圖時，數值也要符合靜態圖
  const view = isLive === false ? START_VIEW : currentView;
  const position = getPosition(view.slider);
  const distance = Math.abs(position);

  // hydrate 之前滑桿可能已經被移動，讓畫面跟上
  useEffect(() => {
    const slider = sliderRef.current?.valueAsNumber;
    if (slider !== undefined && slider !== START_VIEW.slider) {
      setPlayback({ view: { ...START_VIEW, slider }, motion: null });
    }
  }, []);

  // 即時畫面中斷時停在原處，恢復後再繼續
  useAnimationFrame(isPlaying && isVisible && isLive === true, (elapsed) => {
    setPlayback((playback) => advance(playback, elapsed));
  });

  function play(next: Motion) {
    setIsPaused(false);
    // 偏好減少動態時直接跳到終點
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPlayback((playback) => advance({ ...playback, motion: next }, isReduced ? Infinity : 0));
  }

  function start(kind: Motion["kind"]) {
    play({ kind, from: view, progress: 0, isSteered: false });
  }

  function toggleTravel() {
    if (motion?.kind !== "travel") {
      start("travel");
    } else if (isPaused) {
      play(motion);
    } else {
      setIsPaused(true);
    }
  }

  function moveTo(slider: number) {
    setPlayback((playback) => ({
      view: { ...playback.view, slider: Math.round(slider) },
      motion: null,
    }));
  }

  function getTravelLabel(): string {
    if (motion?.kind === "travel") {
      return t(isPaused ? "view.resume" : "view.pause");
    }
    return t(isOtherSide(view.slider) ? "view.travelBack" : "view.travel");
  }

  function getSide() {
    if (view.slider === 0) {
      return "throat";
    }
    return isOtherSide(view.slider) ? "far" : "near";
  }

  function getScene() {
    // 穿越時很快就會經過喉部，不必為此更換說明
    if (distance < THROAT_DISTANCE && !isTraveling) {
      return "throat";
    }
    return isOtherSide(view.slider) ? "far" : "near";
  }

  const side = getSide();
  const distanceText = t("view.radii", {
    value: formatNumber(distance, locale, distance < 1 ? 2 : 1),
  });
  const valueText =
    side === "throat"
      ? t("view.value.throat")
      : t(`view.value.${side}`, { distance: distanceText });

  return (
    <div className="space-y-6">
      <figure>
        <div className="relative aspect-square max-h-[80svh] w-full bg-black sm:aspect-video">
          <img
            src="/wormhole.webp"
            alt={t("view.alt")}
            aria-hidden={isLive === true || undefined}
            width={1280}
            height={720}
            fetchPriority="high"
            className="size-full object-cover"
          />
          <WormholeCanvas
            view={view}
            isLive={isLive === true}
            label={t("view.label")}
            hintId={hintId}
            onLiveChange={setIsLive}
            onVisibleChange={setIsVisible}
            onTurn={(yaw, pitch) => setPlayback((playback) => turnView(playback, yaw, pitch))}
          />
        </div>
        <figcaption className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("view.caption")}
          {isLive !== false && (
            <span id={hintId} data-md-skip className="block noscript:hidden">
              {t("view.hint")}
            </span>
          )}
        </figcaption>
      </figure>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
        <dl className="grid w-full grid-cols-[auto_1fr_auto] gap-x-6 tabular-nums sm:w-auto sm:grid-cols-[6rem_14rem_8rem] sm:gap-x-4">
          {[
            [t("view.side"), t(`view.sides.${side}`)],
            [t("view.distance"), distanceText],
            [
              t("view.mouth"),
              t("view.width", {
                degrees: Math.round((2 * getCriticalAngle(position) * 180) / Math.PI),
              }),
            ],
          ].map(([name, value]) => (
            <div key={name}>
              <dt className="text-sm text-muted-foreground">{name}</dt>
              <dd className="mt-1 sm:text-lg">{value}</dd>
            </div>
          ))}
        </dl>
        {isLive !== false && (
          <div className="flex w-full flex-wrap gap-3 sm:w-auto noscript:hidden">
            <Button
              variant="outline"
              onClick={() => start("turn")}
              className="h-11 flex-1 rounded-sm px-4 text-base"
            >
              {t("view.face")}
            </Button>
            {/* 最小寬度容得下最長的文字，切換成「暫停」時兩個按鈕才不會移動 */}
            <Button
              onClick={toggleTravel}
              className="h-11 min-w-44 flex-1 gap-2 rounded-sm px-4 text-base"
            >
              {isTraveling ? <Pause aria-hidden /> : <Play aria-hidden />}
              {getTravelLabel()}
            </Button>
          </div>
        )}
      </div>
      {isLive === false ? (
        <p className="leading-relaxed text-pretty">{t("view.unsupported")}</p>
      ) : (
        <div className="noscript:hidden">
          <RangeSlider
            ref={sliderRef}
            min={-SLIDER_LIMIT}
            max={SLIDER_LIMIT}
            step={motion ? "any" : 1}
            value={view.slider}
            onChange={(event) => moveTo(event.currentTarget.valueAsNumber)}
            autoComplete="off"
            aria-label={t("view.slider")}
            aria-valuetext={valueText}
          />
          <div aria-hidden className="relative h-6 text-xs text-muted-foreground tabular-nums">
            {[...TICKS.map((tick) => -tick), 0, ...TICKS].map((tick) => (
              <span
                key={tick}
                className="absolute top-0 -translate-x-1/2"
                style={{ left: `${50 + (getSliderValue(tick) / SLIDER_LIMIT) * 50}%` }}
              >
                {tick === 0 ? t("view.sides.throat") : Math.abs(tick)}
              </span>
            ))}
          </div>
          <div aria-hidden className="flex justify-between text-sm">
            <span>{t("view.sides.near")}</span>
            <span>{t("view.sides.far")}</span>
          </div>
          <p role="status" className="mt-4 max-w-prose leading-relaxed text-pretty">
            {t(`view.scene.${getScene()}`)}
          </p>
        </div>
      )}
    </div>
  );
}
