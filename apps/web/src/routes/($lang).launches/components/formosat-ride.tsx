import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";

import type { LiveRideProps } from "../live-ride/live-ride";
import { getRide, STAGES } from "../live-ride/ride-flight";
import { useRideTexts } from "../live-ride/use-ride-texts";
import { RideControlsSpace } from "./ride-controls-space";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖，也收起替控制項預留的高度
const LiveRide = lazy<ComponentType<LiveRideProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-ride/live-ride").catch(() => ({
    default: () => <span hidden data-unavailable />,
  }));
});

/** 福衛五號從起飛到衛星分離；特效開啟時可以播放與換階段，否則是第一節分離的圖。不需要即時的發射資料 */
export function FormosatRide() {
  const { t } = useTranslation("launches");
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();
  const { getTimeText, getAltitudeText, getSpeedText } = useRideTexts();

  return (
    <section aria-labelledby="ride-title" className="group/ride">
      <h2 id="ride-title" className="text-2xl font-bold text-balance sm:text-3xl">
        {t("ride.title")}
      </h2>
      <p className="mt-2 max-w-prose leading-relaxed text-pretty">{t("ride.lead")}</p>
      <div
        data-bleed
        data-md-skip
        // 夜視時調暗才不會刺眼
        className="relative left-1/2 mt-4 in-[.night]:brightness-50 h-96 w-screen -translate-x-1/2 overflow-hidden sm:h-120 lg:h-144 print:hidden"
      >
        <picture>
          <source media="(width < 40rem)" srcSet="/launches/ride-small.webp" />
          <img
            src="/launches/ride.webp"
            alt=""
            width={1920}
            height={576}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        </picture>
        {effects === "on" && (
          <Suspense>
            <LiveRide controlsRef={controlsRef} />
          </Suspense>
        )}
      </div>
      {/* 靜態與即時的說明疊在一起，並以看不見的控制項預留高度，換過去時版面不動 */}
      <div data-md-skip className="mt-4 grid grid-cols-1 *:[grid-area:1/1] print:hidden">
        <p className="group-has-[canvas]/ride:invisible">{t("ride.still")}</p>
        <div
          ref={controlsRef}
          className="grid grid-cols-1 not-effects:hidden group-has-data-unavailable/ride:hidden *:[grid-area:1/1]"
        >
          <RideControlsSpace />
        </div>
      </div>
      <ol className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
        {STAGES.map(({ id, time }) => {
          const ride = getRide(time);
          return (
            <li key={id} className="border-t border-foreground pt-3">
              <h3 className="font-bold">{t(`ride.stages.${id}.name`)}</h3>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {getTimeText(time)}
                <span className="block">
                  {t("ride.altitude")} {getAltitudeText(ride)}
                </span>
                <span className="block">
                  {t("ride.speed")} {getSpeedText(ride)}
                </span>
              </p>
              <p className="mt-2 leading-relaxed text-pretty">{t(`ride.stages.${id}.text`)}</p>
            </li>
          );
        })}
      </ol>
      <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        <Trans
          t={t}
          i18nKey="ride.note"
          components={{
            telemetry: <SourceLink href="https://github.com/shahar603/Telemetry-Data" />,
            gibs: <SourceLink href="https://nasa-gibs.github.io/gibs-api-docs/" />,
          }}
        />
      </p>
    </section>
  );
}
