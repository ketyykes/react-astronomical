import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";

import type { LiveFlightProps } from "../live-flight/live-flight";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖
const LiveFlight = lazy<ComponentType<LiveFlightProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-flight/live-flight").catch(() => ({ default: () => null }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)",
};

/** 航海家一號從 1977 年飛到現在；特效開啟時可以播放、換視角與轉動，否則是一張圖 */
export function FlightView({ now }: { now: Date }) {
  const { t } = useTranslation("probes");
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="flight-title" className="group/flight">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="flight-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("flight.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">{t("flight.answer")}</p>
        </div>
        <div
          data-md-skip
          style={MASK}
          className="relative left-1/2 mt-2 h-112 w-screen -translate-x-1/2 overflow-hidden lg:h-160 print:hidden"
        >
          <picture>
            <source media="(width < 40rem)" srcSet="/probes/flight-small.webp" />
            <img
              src="/probes/flight.webp"
              alt=""
              width={1920}
              height={640}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full object-cover"
            />
          </picture>
          {effects === "on" && (
            <Suspense>
              <LiveFlight controlsRef={controlsRef} end={now.getTime()} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並預留控制項的高度，換過去時版面不動 */}
        <div
          data-md-skip
          className="mt-2 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1] print:hidden"
        >
          <p className="group-has-[canvas]/flight:invisible">{t("flight.still")}</p>
          <div
            ref={controlsRef}
            className="min-h-92 not-effects:hidden group-has-data-unavailable/flight:hidden sm:min-h-67 lg:min-h-54 max-[22rem]:min-h-99 max-[19rem]:min-h-111 max-[17rem]:min-h-117 max-[16rem]:min-h-137 max-[28rem]:[&:lang(en)]:min-h-99 max-[22rem]:[&:lang(en)]:min-h-112 max-[19rem]:[&:lang(en)]:min-h-124 max-[17rem]:[&:lang(en)]:min-h-130 max-[16rem]:[&:lang(en)]:min-h-164"
          />
        </div>
        <p className="mt-4 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          <Trans
            t={t}
            i18nKey="flight.note"
            components={{ horizons: <SourceLink href="https://ssd.jpl.nasa.gov/horizons/" /> }}
          />
        </p>
      </section>
    </DeepSpace>
  );
}
