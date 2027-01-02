import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";

import type { LiveFlybyProps } from "../live-flyby/live-flyby";
import { SOURCES } from "../sources";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖
const LiveFlyby = lazy<ComponentType<LiveFlybyProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-flyby/live-flyby").catch(() => ({ default: () => null }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)",
};

/** 阿波菲斯 2029 年掠過地球；特效開啟時可以播放、換視角與轉頭，否則是一張圖 */
export function FlybyView() {
  const { t } = useTranslation("asteroids");
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="flyby-title" className="group/flyby">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="flyby-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("flyby.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">{t("flyby.answer")}</p>
        </div>
        <div
          data-md-skip
          style={MASK}
          className="relative left-1/2 mt-2 h-112 w-screen -translate-x-1/2 overflow-hidden lg:h-160 print:hidden"
        >
          <picture>
            <source media="(width < 40rem)" srcSet="/asteroids/flyby-small.webp" />
            <img
              src="/asteroids/flyby.webp"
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
              <LiveFlyby controlsRef={controlsRef} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並預留控制項的高度，換過去時版面不動 */}
        <div
          data-md-skip
          className="mt-2 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1] print:hidden"
        >
          <p className="group-has-[canvas]/flyby:invisible">{t("flyby.still")}</p>
          <div
            ref={controlsRef}
            className="min-h-66 not-effects:hidden group-has-data-unavailable/flyby:hidden max-[24rem]:min-h-74 max-[22.5rem]:min-h-86 max-[17rem]:min-h-111 sm:min-h-56 lg:min-h-50"
          />
        </div>
        <p className="mt-4 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          <Trans
            t={t}
            i18nKey="flyby.note"
            components={{ horizons: <SourceLink href={SOURCES.horizons} /> }}
          />
        </p>
      </section>
    </DeepSpace>
  );
}
