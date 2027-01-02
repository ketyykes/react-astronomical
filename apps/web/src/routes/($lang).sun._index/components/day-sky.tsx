import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";
import type { SunDay } from "@/lib/astronomy/sun-times";
import type { City } from "@/lib/cities";

import type { LiveDayProps } from "../live-day/live-day";
import { LightBand } from "./light-band";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖
const LiveDay = lazy<ComponentType<LiveDayProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-day/live-day").catch(() => ({ default: () => null }));
});

/** 朝太陽看到的海平線與天空；特效開啟時可以換時刻，否則是台北日落前的圖。now 為 null 代表看的不是今天 */
export function DaySky({ day, city, now }: { day: SunDay; city: City; now: number | null }) {
  const { t } = useTranslation(["sun", "cities"]);
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();

  return (
    // 沒有圖就沒有意義，列印與 Markdown 版都略過
    <figure aria-labelledby="day-sky-title" data-md-skip className="group/day print:hidden">
      <h2 id="day-sky-title" className="text-2xl font-bold text-balance sm:text-3xl">
        {t("sky.title")}
      </h2>
      <div
        data-bleed
        // 夜視時調暗，白天的天空才不會刺眼
        className="relative left-1/2 mt-4 in-[.night]:brightness-50 h-96 w-screen -translate-x-1/2 overflow-hidden sm:h-120 lg:h-144"
      >
        <picture>
          <source media="(width < 40rem)" srcSet="/sun/sunset-small.webp" />
          <img
            src="/sun/sunset.webp"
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
            <LiveDay day={day} city={city} controlsRef={controlsRef} />
          </Suspense>
        )}
      </div>
      {/* 預留控制項的高度，即時畫面出現時下方的版面不動 */}
      <div
        ref={controlsRef}
        className="mt-4 h-44 not-effects:hidden max-[24rem]:[&:lang(en)]:h-49 max-[20rem]:h-62 max-[20rem]:[&:lang(en)]:h-62"
      />
      <div className="mt-2 not-effects:mt-6">
        <LightBand day={day} city={city} now={now} />
      </div>
      <figcaption className="mt-4 max-w-prose space-y-2 leading-relaxed text-pretty">
        {/* 靜態與即時的說明疊在一起，換過去時版面不動 */}
        <div className="grid *:[grid-area:1/1]">
          <p className="group-has-[canvas]/day:invisible">{t("sky.still")}</p>
          <p className="invisible group-has-[canvas]/day:visible not-effects:hidden">
            {t("sky.live", { city: t(`cities:${city.id}`) })}
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          <Trans
            t={t}
            i18nKey="sky.note"
            components={{
              atmosphere: <SourceLink href="https://sebh.github.io/publications/egsr2020.pdf" />,
            }}
          />
        </p>
      </figcaption>
    </figure>
  );
}
