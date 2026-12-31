import { Button } from "@react-astronomical/ui/components/button";
import { cn } from "@react-astronomical/ui/lib/utils";
import { type ComponentProps, type CSSProperties, memo, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import rimDark from "@/assets/well/rim-dark.webp";
import rimLight from "@/assets/well/rim-light.webp";
import wallDark from "@/assets/well/wall-dark.webp";
import wallLight from "@/assets/well/wall-light.webp";
import wallSmallDark from "@/assets/well/wall-small-dark.webp";
import wallSmallLight from "@/assets/well/wall-small-light.webp";
import { CHART_TURN_VARIABLE, TURN_STYLE } from "@/components/sky-chart/chart-turn";
import { SkyChartFigure } from "@/components/sky-chart/sky-chart";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useCompass } from "@/hooks/use-compass";
import { useLocale } from "@/hooks/use-locale";
import { getBodyPosition, type SkyFrame } from "@/lib/astronomy/sky-frame";
import { getDirectionKey } from "@/lib/direction";
import { formatTime } from "@/lib/format-time";
import { getSkyGradient } from "@/lib/live-sky/sky-colors";

import { useLiveSky } from "../use-live-sky";

import wellStyle from "./well.css?inline";

// 面向的方位改變時只更新文字，不必重新排列星圖上的名稱
const Figure = memo(SkyChartFigure);

/** 井壁與井緣，由 CSS 決定顯示亮色或暗色；沒有顯示的那一張因為 lazy 不會下載 */
function Stone() {
  return (
    <>
      <picture>
        <source media="(width >= 64rem)" srcSet={wallLight} />
        <img
          src={wallSmallLight}
          alt=""
          loading="lazy"
          fetchPriority="high"
          className="well-wall dark:hidden"
        />
      </picture>
      <picture>
        <source media="(width >= 64rem)" srcSet={wallDark} />
        <img
          src={wallSmallDark}
          alt=""
          loading="lazy"
          fetchPriority="high"
          className="well-wall hidden dark:block"
        />
      </picture>
    </>
  );
}

function Rim() {
  return (
    <>
      <img src={rimLight} alt="" loading="lazy" className="well-rim dark:hidden" />
      <img src={rimDark} alt="" loading="lazy" className="well-rim hidden dark:block" />
    </>
  );
}

/**
 * 從井底看到的星圖：石砌的井壁圍著井口，特效開啟時井口裡是即時繪製的星空，可以快轉到天亮。
 * 也可以跟著手機方向轉動，面向的方位在下方
 */
export function WellChart({
  frame,
  cloud,
  ...props
}: Omit<ComponentProps<typeof SkyChartFigure>, "isInWell" | "isTurning"> & {
  frame: SkyFrame;
  // 現在的雲量（%）；星圖不是此刻或沒有預報時為 null
  cloud: number | null;
}) {
  const { t } = useTranslation(["home", "common"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const wellRef = useRef<HTMLDivElement>(null);
  const mouthRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLParagraphElement>(null);
  const { timeZone } = props.city;

  const live = useLiveSky(mouthRef, {
    frame,
    cloud: (cloud ?? 0) / 100,
    onTime: (time) => {
      const text = formatTime(new Date(time), locale, timeZone);
      if (clockRef.current && clockRef.current.textContent !== text) {
        clockRef.current.textContent = text;
      }
    },
  });
  const isStill = live.phase === "still";
  // 特效關閉時不留位置；畫到一半才發現裝置跑不動時留著，正在讀的內容才不會跳動
  const automaticClass = live.isUnavailable ? undefined : "not-effects:hidden";

  // 每秒更新數十次，直接改 CSS 變數而不重新渲染；原圖南方在下，因此面向南方時不用轉
  const { isSupported, status, direction, start, stop } = useCompass((heading) => {
    wellRef.current?.style.setProperty(CHART_TURN_VARIABLE, `${heading - 180}deg`);
  });
  const isStarted = ["requesting", "waiting", "raised", "on"].includes(status);
  const isTurning = status === "on";

  function getMessage(): string {
    if (status === "on" && direction !== null) {
      const key = getDirectionKey(direction);
      return t("compass.facing", { direction: t(`common:directions.${key}`) });
    }
    if (status === "raised") return t("compass.raised");
    if (isStarted) return t("compass.waiting");
    if (status === "denied") return t("compass.denied");
    if (status === "unavailable") return t("compass.unavailable");
    return "";
  }

  return (
    <div
      ref={wellRef}
      data-well
      data-live={live.isLive || undefined}
      data-playing={!isStill || undefined}
      // 雲愈多，連線愈淡，不和看不見的星搶眼
      style={{ "--line-opacity": live.isLive ? 0.75 - (cloud ?? 0) / 250 : 0.75 } as CSSProperties}
      className="group/well relative"
    >
      {/* 直接寫在 HTML 裡，不必多等一個樣式檔，文字才不會比較晚出現 */}
      <style href="well" precedence="default">
        {wellStyle}
      </style>
      <div
        aria-hidden
        className="well pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto aspect-square max-w-160"
      >
        <Stone />
        <div className="absolute inset-0" style={isTurning ? TURN_STYLE : undefined}>
          <Rim />
          <div
            ref={mouthRef}
            className="well-mouth"
            style={{
              background: getSkyGradient(getBodyPosition(frame, "sun", frame.start).altitude),
            }}
          />
        </div>
      </div>
      <Figure {...props} isInWell isTurning={isTurning} />
      {/* 快轉時圖上的名稱會隱藏，時刻寫在井口下半部，不影響版面 */}
      {!isStill && (
        <div className="dark pointer-events-none absolute inset-x-0 top-0 mx-auto flex aspect-square max-w-160 items-end justify-center pb-[19%] print:hidden">
          <p
            ref={clockRef}
            aria-hidden
            className="text-3xl font-bold text-foreground tabular-nums [text-shadow:0_0_0.5em_var(--sky),0_0_0.25em_var(--sky)]"
          >
            {formatTime(new Date(frame.start), locale, timeZone)}
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {live.canPlay && (
          <div className={automaticClass}>
            <Button
              variant="outline"
              onClick={isStill ? live.play : live.stop}
              // 即時畫面準備好之前先留位置，出現時版面才不會跳動
              className={cn(
                "h-auto min-h-11 px-4 py-2 text-base whitespace-normal",
                !live.isLive && "invisible",
              )}
            >
              {t(isStill ? "live.play" : "live.stop")}
            </Button>
          </div>
        )}
        <Link
          to={getCityPath("/sky")}
          className="inline-flex min-h-11 items-center underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("chart.more")}
        </Link>
      </div>
      <p aria-live="polite" className="sr-only">
        {live.phase === "ended" && t("live.ended")}
      </p>
      {/* 即時畫面出現之前先留位置 */}
      <p
        className={cn(
          "mx-auto mt-3 max-w-prose text-center text-sm text-muted-foreground",
          automaticClass,
          !live.isLive && "invisible",
        )}
      >
        <span className="inline-block">
          <Trans
            t={t}
            i18nKey="live.milkyWay"
            components={{ source: <SourceLink href="https://svs.gsfc.nasa.gov/4851/" /> }}
          />
        </span>
        {cloud !== null && cloud > 0 && (
          <>
            {" "}
            {/* 快轉時不畫雲 */}
            <span className={cn("inline-block", !isStill && "invisible")}>
              {t("live.cloud", { cloud })}
            </span>
          </>
        )}
      </p>

      {/* 觸控裝置先預留按鈕的高度，hydration 後出現時版面不會跳動 */}
      <div className="mx-auto mt-4 hidden max-w-prose text-center pointer-coarse:block noscript:hidden">
        <div className="min-h-11">
          {isSupported && (
            <Button
              variant="outline"
              onClick={isStarted ? stop : start}
              className="h-11 rounded-sm px-4 text-base"
            >
              {t(isStarted ? "compass.stop" : "compass.start")}
            </Button>
          )}
        </div>
        <p
          role="status"
          className={isStarted ? "mt-3 text-lg font-bold" : "text-pretty not-empty:mt-3"}
        >
          {getMessage()}
        </p>
        {isStarted && (
          <p className="mt-1 text-sm text-pretty text-muted-foreground">{t("compass.help")}</p>
        )}
      </div>
    </div>
  );
}
