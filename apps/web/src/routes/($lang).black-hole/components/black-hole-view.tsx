import { Button } from "@react-astronomical/ui/components/button";
import { Checkbox } from "@react-astronomical/ui/components/checkbox";
import { Label } from "@react-astronomical/ui/components/label";
import { Pause, Play } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";

import { DISTANCE, ELEVATION, START_VIEW, turnView } from "../orbit-view";
import { SpinningFigure } from "./spinning-figure";

// 高於此角度就看得到完整的盤面，不再強調背面的光
const HIGH_ELEVATION = 30;
const TOP_ELEVATION = 75;
const SCENES = ["low", "high", "top"] as const;

/** 黑洞的模擬畫面：可以調整觀看角度與距離，並比較有沒有都卜勒效應 */
export function BlackHoleView() {
  const { t } = useTranslation(["black-hole", "common"]);
  const dopplerId = useId();
  const reasonId = useId();
  const elevationRef = useRef<HTMLInputElement>(null);
  const distanceRef = useRef<HTMLInputElement>(null);
  // null 表示還不知道瀏覽器能不能顯示即時畫面
  const [isLive, setIsLive] = useState<boolean | null>(null);
  const [currentView, setView] = useState(START_VIEW);
  // null 表示還不知道系統是否偏好減少動態
  const [isSpinning, setIsSpinning] = useState<boolean | null>(null);

  useEffect(() => {
    setIsSpinning(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    // hydrate 之前滑桿可能已經被移動，讓畫面跟上
    const elevation = elevationRef.current?.valueAsNumber ?? START_VIEW.elevation;
    const distance = distanceRef.current?.valueAsNumber ?? START_VIEW.distance;
    setView((current) => ({ ...current, elevation, distance }));
  }, []);

  // 只剩靜態圖時，說明也要符合靜態圖
  const view = isLive === false ? START_VIEW : currentView;

  function getScene() {
    if (view.elevation >= TOP_ELEVATION) {
      return "top";
    }
    return view.elevation >= HIGH_ELEVATION ? "high" : "low";
  }

  const elevation = Math.round(view.elevation);
  const sliders = [
    {
      id: "elevation",
      ref: elevationRef,
      range: ELEVATION,
      value: elevation,
      valueText:
        elevation === ELEVATION.max
          ? t("view.elevation.top")
          : t("view.elevation.value", { degrees: elevation }),
    },
    {
      id: "distance",
      ref: distanceRef,
      range: DISTANCE,
      value: view.distance,
      valueText: t("view.distance.value", { radii: view.distance }),
    },
  ] as const;

  return (
    <div className="space-y-8">
      <SpinningFigure
        orbit={view}
        isSpinning={isSpinning === true}
        isLive={isLive}
        onLiveChange={setIsLive}
        onTurn={(yaw, pitch) => setView((current) => turnView(current, yaw, pitch))}
      />
      <div className="space-y-6">
        {isLive === false ? (
          <p className="leading-relaxed text-pretty">{t("common:liveView.unsupported")}</p>
        ) : (
          <div data-md-skip className="grid gap-x-12 gap-y-4 sm:grid-cols-2 noscript:hidden">
            {sliders.map(({ id, ref, range, value, valueText }) => (
              <div key={id}>
                <div className="flex justify-between gap-4 tabular-nums">
                  <span className="text-muted-foreground">{t(`view.${id}.label`)}</span>
                  <span className="text-right">{valueText}</span>
                </div>
                <RangeSlider
                  ref={ref}
                  min={range.min}
                  max={range.max}
                  value={value}
                  onChange={(event) => {
                    const next = event.currentTarget.valueAsNumber;
                    setView((current) => ({ ...current, [id]: next }));
                  }}
                  autoComplete="off"
                  aria-label={t(`view.${id}.label`)}
                  aria-valuetext={valueText}
                />
                <div aria-hidden className="flex justify-between text-sm text-muted-foreground">
                  <span>{t(`view.${id}.min`)}</span>
                  <span>{t(`view.${id}.max`)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
        {/* 每段說明都疊在同一格，高度以最長的為準，切換時下方的控制項才不會移動 */}
        <div className="grid max-w-prose leading-relaxed text-pretty *:col-start-1 *:row-start-1">
          <p role="status">{t(`view.scene.${getScene()}`)}</p>
          {SCENES.map((scene) => (
            <p key={scene} aria-hidden data-md-skip className="invisible">
              {t(`view.scene.${scene}`)}
            </p>
          ))}
        </div>
        <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-4 border-t pt-6">
          <div className="max-w-prose space-y-2">
            {isLive !== false && (
              <Label data-md-skip className="min-h-6 gap-3 text-base noscript:hidden">
                <Checkbox
                  checked={view.hasDoppler}
                  onCheckedChange={(hasDoppler) =>
                    setView((current) => ({ ...current, hasDoppler }))
                  }
                  // 元件要等 hydrate 後才會自己找到標籤，直接指定
                  aria-labelledby={dopplerId}
                  aria-describedby={reasonId}
                  className="size-5"
                />
                <span id={dopplerId}>{t("view.doppler.label")}</span>
              </Label>
            )}
            <p id={reasonId} className="leading-relaxed text-pretty text-muted-foreground">
              {t("view.doppler.reason")}
            </p>
          </div>
          {isLive !== false && (
            <Button
              variant="outline"
              onClick={() => setIsSpinning(isSpinning === false)}
              className="h-11 gap-2 rounded-sm px-4 text-base max-sm:w-full noscript:hidden"
            >
              {isSpinning === false ? <Play aria-hidden /> : <Pause aria-hidden />}
              {t(isSpinning === false ? "view.play" : "view.pause")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
