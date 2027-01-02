import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";
import type { City } from "@/lib/cities";

import type { ConstellationList } from "../constellation-list.server";
import { AtlasControls } from "../live-atlas/atlas-controls";
import type { LiveAtlasProps } from "../live-atlas/live-atlas";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖，也收起替控制項預留的高度
const LiveAtlas = lazy<ComponentType<LiveAtlasProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-atlas/live-atlas").catch(() => ({
    default: () => <span hidden data-unavailable />,
  }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)",
};

/** 真實的星空上疊著星座的連線與圖像；特效開啟時可以轉動與換星座，否則是獵戶座一帶的圖 */
export function ConstellationAtlas({
  list,
  city,
  isTonight,
}: {
  list: ConstellationList;
  city: City;
  isTonight: boolean;
}) {
  const { t } = useTranslation("constellations");
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="atlas-title" className="group/atlas">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="atlas-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("atlas.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">{t("atlas.answer")}</p>
        </div>
        <div
          data-md-skip
          style={MASK}
          className="relative left-1/2 mt-2 h-112 w-screen -translate-x-1/2 overflow-hidden lg:h-160 print:hidden"
        >
          <picture>
            <source media="(width < 28rem)" srcSet="/constellations/orion-small.webp" />
            <img
              src="/constellations/orion.webp"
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
              <LiveAtlas controlsRef={controlsRef} list={list} city={city} isTonight={isTonight} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並以看不見的控制項預留高度，換過去時版面不動 */}
        <div data-md-skip className="mt-2 grid grid-cols-1 *:[grid-area:1/1] print:hidden">
          <p className="leading-relaxed text-pretty group-has-[canvas]/atlas:invisible">
            {t("atlas.still")}
          </p>
          <div
            ref={controlsRef}
            className="grid grid-cols-1 not-effects:hidden group-has-data-unavailable/atlas:hidden *:[grid-area:1/1]"
          >
            <div aria-hidden inert className="invisible">
              <AtlasControls
                list={list}
                city={city}
                isTonight={isTonight}
                isPlaying={false}
                // 名稱最長的一座
                current="tra"
                isSpacer
              />
            </div>
          </div>
        </div>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          <Trans
            t={t}
            i18nKey="atlas.note"
            components={{
              artist: <SourceLink href="http://www.johanmeuris.eu/" />,
              stellarium: (
                <SourceLink href="https://github.com/Stellarium/stellarium/tree/master/skycultures/modern" />
              ),
              license: <SourceLink href="https://artlibre.org/licence/lal/en/" />,
              map: <SourceLink href="https://svs.gsfc.nasa.gov/4851/" />,
            }}
          />
        </p>
      </section>
    </DeepSpace>
  );
}
