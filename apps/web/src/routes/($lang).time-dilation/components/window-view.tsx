import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";
import type { DestinationId } from "@/lib/physics/time-dilation";

import type { LiveWindowProps } from "../live-window/live-window";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖
const LiveWindow = lazy<ComponentType<LiveWindowProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-window/live-window").catch(() => ({ default: () => null }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)",
};
const SOURCES = {
  aberration: "https://en.wikipedia.org/wiki/Relativistic_aberration",
  doppler: "https://en.wikipedia.org/wiki/Relativistic_Doppler_effect",
};

/** 接近光速時從船上看到的星空；特效開啟時可以換速度與轉頭，否則是飛往比鄰星的圖 */
export function WindowView({ trip, beta }: { trip: DestinationId; beta: number }) {
  const { t } = useTranslation("time-dilation");
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="window-title" className="group/window">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="window-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("window.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">{t("window.answer")}</p>
        </div>
        <div
          data-md-skip
          style={MASK}
          className="@container-size relative left-1/2 mt-2 h-96 w-screen -translate-x-1/2 overflow-hidden sm:h-120 lg:h-144 print:hidden"
        >
          <picture>
            <source media="(width < 40rem)" srcSet="/time-dilation/window-small.webp" />
            <img
              src="/time-dilation/window.webp"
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
              <LiveWindow trip={trip} beta={beta} controlsRef={controlsRef} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並預留控制項的高度，換過去時版面不動 */}
        <div
          data-md-skip
          className="mt-2 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1] print:hidden"
        >
          <p className="group-has-[canvas]/window:invisible">{t("window.still")}</p>
          <div
            ref={controlsRef}
            className="min-h-60 max-w-prose not-effects:hidden max-[20rem]:min-h-80 sm:min-h-42 [&:lang(en)]:min-h-80 max-[20rem]:[&:lang(en)]:min-h-126 sm:[&:lang(en)]:min-h-54 md:[&:lang(en)]:min-h-48"
          />
        </div>
        <p className="mt-4 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          <Trans
            t={t}
            i18nKey="window.note"
            components={{
              aberration: <SourceLink href={SOURCES.aberration} />,
              doppler: <SourceLink href={SOURCES.doppler} />,
            }}
          />
        </p>
      </section>
    </DeepSpace>
  );
}
