import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";
import type { StreetSunset } from "@/lib/astronomy/street-sunsets";

import type { LiveStreetProps } from "../live-street/live-street";
import { StreetControlsSpace } from "./street-controls-space";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖
const LiveStreet = lazy<ComponentType<LiveStreetProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-street/live-street").catch(() => ({ default: () => null }));
});

/** 沿著街道往夕陽看的景色；特效開啟時可以換時刻、日期與街道，否則是太陽在街道中間的圖 */
export function StreetView({ events }: { events: StreetSunset[] }) {
  const { t } = useTranslation("street-sunsets");
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();

  return (
    // 沒有圖就沒有意義，列印與 Markdown 版都略過
    <figure aria-labelledby="street-view-title" data-md-skip className="group/street print:hidden">
      <h2 id="street-view-title" className="text-2xl font-bold text-balance sm:text-3xl">
        {t("view.title")}
      </h2>
      <p className="mt-2 max-w-prose leading-relaxed text-pretty">{t("view.lead")}</p>
      <div
        data-bleed
        // 夜視只剩紅色，黃色的天空會和太陽一樣亮：先轉色相，讓紅色的部分變成藍色的亮度，再調暗才不會刺眼
        className="relative left-1/2 mt-4 in-[.night]:brightness-70 in-[.night]:hue-rotate-120 h-96 w-screen -translate-x-1/2 overflow-hidden sm:h-120 lg:h-144"
      >
        <picture>
          <source media="(width < 40rem)" srcSet="/sun/street-small.webp" />
          <img
            src="/sun/street.webp"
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
            <LiveStreet events={events} controlsRef={controlsRef} />
          </Suspense>
        )}
      </div>
      {/* 以看不見的控制項預留高度，即時畫面出現時下方的版面不動 */}
      <div
        ref={controlsRef}
        className="mt-4 grid grid-cols-1 not-effects:hidden group-has-data-unavailable/street:hidden *:[grid-area:1/1]"
      >
        <StreetControlsSpace streets={events.map(({ street }) => street)} />
      </div>
      <p className="mt-4 effects:hidden group-has-data-unavailable/street:block!">
        {t("view.still")}
      </p>
      <figcaption className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
        <Trans
          t={t}
          i18nKey="view.note"
          components={{
            atmosphere: <SourceLink href="https://sebh.github.io/publications/egsr2020.pdf" />,
          }}
        />
        {/* 靜態圖沒有前後 10 天可以選 */}
        <span className="not-effects:hidden group-has-data-unavailable/street:hidden">
          {" "}
          {t("view.compare")}
        </span>
      </figcaption>
    </figure>
  );
}
