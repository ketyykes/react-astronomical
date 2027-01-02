import { Button } from "@react-astronomical/ui/components/button";
import { type KeyboardEvent, type RefObject, useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";

import { RangeSlider } from "@/components/range-slider";
import { useLocale } from "@/hooks/use-locale";
import { MAX_ZOOM, MIN_ZOOM, SCALE_OBJECTS } from "@/lib/physics/cosmic-scale";
import {
  formatInlineName,
  formatLength,
  formatLightTime,
  formatRatio,
} from "@/lib/physics/cosmic-scale-format";

import { useZoomGestures, type Zoom } from "../use-zoom";
import { ImageCredits } from "./image-credits";
import { ScaleScene } from "./scale-scene";

// 滑桿上的鍵盤操作：往更大或更小的下一站
const KEY_STEPS: Record<string, 1 | -1> = {
  ArrowRight: 1,
  ArrowUp: 1,
  PageUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageDown: -1,
};

/** 縮放圖、滑桿與目前物體的說明；ref 是圖與滑桿的容器，縮放時由上層直接更新裡面的元素 */
export function ScaleExplorer({
  ref,
  zoom,
}: {
  ref: RefObject<HTMLDivElement | null>;
  zoom: Zoom;
}) {
  const { t } = useTranslation("scale");
  const { locale } = useLocale();
  const titleId = useId();
  const sliderRef = useRef<HTMLInputElement>(null);
  const { index, initialZoom, hasMoved, goTo, step, follow } = zoom;
  const { id, meters } = SCALE_OBJECTS[index];
  const previous = index > 0 ? SCALE_OBJECTS[index - 1] : null;
  const name = t(`objects.${id}.name`);
  const valueText = t("explorer.value", { name, size: formatLength(t, meters, locale) });

  useZoomGestures(ref, zoom);

  // hydrate 之前滑桿可能已經被移動，讓畫面跟上；只在掛載時檢查一次
  useEffect(() => {
    const moved = sliderRef.current!.valueAsNumber;
    if (Math.abs(moved - initialZoom) > 0.01) {
      follow(moved);
    }
  }, []);

  function handleKeyDown(event: KeyboardEvent) {
    const direction = KEY_STEPS[event.key];
    if (direction) {
      event.preventDefault();
      step(direction);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      goTo(event.key === "Home" ? 0 : SCALE_OBJECTS.length - 1);
    }
  }

  const facts = [
    { label: t("explorer.size"), value: formatLength(t, meters, locale) },
    previous
      ? {
          label: t("explorer.ratio", {
            name: formatInlineName(t(`objects.${previous.id}.name`), locale),
          }),
          value: t("explorer.ratioValue", { ratio: formatRatio(index, locale) }),
        }
      : { label: t("explorer.noPrevious"), value: t("explorer.first") },
    { label: t("explorer.light"), value: formatLightTime(t, meters, locale) },
  ];

  return (
    <section
      id="chart"
      data-md-skip
      aria-labelledby={titleId}
      className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[1fr_18rem]"
    >
      <h2 id={titleId} className="sr-only">
        {t("explorer.title")}
      </h2>
      {/* 直向滑動用來捲動頁面，雙指才縮放 */}
      <div ref={ref} className="min-w-0 touch-pan-y">
        <ScaleScene zoom={initialZoom} label={t("explorer.chart", { name })} onPick={goTo} />
        <div
          aria-hidden
          className="my-1 flex h-3 items-center gap-3 border-x border-foreground text-sm tabular-nums before:h-px before:flex-1 before:bg-foreground after:h-px after:flex-1 after:bg-foreground"
        >
          <span data-frame>
            {t("explorer.frame", { length: formatLength(t, 10 ** initialZoom, locale, 2) })}
          </span>
        </div>
        {/* 手機上滑桿自成一列，才有足夠的長度。
            縮放途中按鈕是否停用由上層更新，因此不用 disabled；在兩端按下去也只會停在原處 */}
        <div className="mt-4 flex items-center justify-between gap-x-6 max-sm:flex-wrap noscript:hidden">
          <Button
            variant="outline"
            onClick={() => step(-1)}
            data-smaller
            aria-disabled={index === 0}
            className="h-11 rounded-sm px-4 text-base aria-disabled:opacity-50"
          >
            {t("explorer.smaller")}
          </Button>
          <div className="min-w-0 flex-1 max-sm:order-first max-sm:mb-1 max-sm:basis-full">
            <RangeSlider
              ref={sliderRef}
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step="any"
              defaultValue={initialZoom}
              onChange={(event) => follow(event.currentTarget.valueAsNumber)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
              aria-label={t("explorer.slider")}
              aria-valuetext={valueText}
            />
          </div>
          <Button
            variant="outline"
            onClick={() => step(1)}
            data-larger
            aria-disabled={index === SCALE_OBJECTS.length - 1}
            className="h-11 rounded-sm px-4 text-base aria-disabled:opacity-50"
          >
            {t("explorer.larger")}
          </Button>
        </div>
      </div>
      {/* 依各語系與寬度最長的內容預留行數，縮放時下方才不會跳動 */}
      <div className="lg:pt-8">
        <h3 className="flex items-end text-2xl font-bold max-sm:[&:lang(en)]:text-xl max-[22.4rem]:[&:lang(en)]:min-h-[2lh] lg:[&:lang(en)]:min-h-[2lh] lg:[&:lang(en)]:text-xl">
          {name}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">{t(`objects.${id}.measure`)}</p>
        {/* 窄螢幕上名稱與數值排在同一列，圖和說明才放得進同一個畫面 */}
        <dl className="mt-4 border-t tabular-nums">
          {facts.map(({ label, value }) => (
            <div
              key={label}
              className="border-b py-3 max-lg:flex max-lg:min-h-13 max-[20rem]:flex-wrap max-lg:items-center max-lg:justify-between max-lg:gap-4 max-lg:py-1"
            >
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-xl font-bold max-lg:shrink-0 lg:mt-1">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 min-h-[2lh] leading-relaxed text-pretty [&:lang(en)]:min-h-[4lh] sm:max-lg:[&:lang(en)]:min-h-[2lh]">
          {t(`objects.${id}.comparison`)}
        </p>
        <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground noscript:hidden">
          {t("explorer.hint")}
        </p>
        <noscript>
          <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
            {t("explorer.noscript", { name })}
          </p>
        </noscript>
        <p role="status" className="sr-only">
          {hasMoved && valueText}
        </p>
      </div>
      <ImageCredits />
    </section>
  );
}
