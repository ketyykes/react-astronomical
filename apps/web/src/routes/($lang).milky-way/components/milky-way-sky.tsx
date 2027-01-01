import { cn } from "@react-astronomical/ui/lib/utils";
import { type ComponentType, lazy, Suspense, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import type { MilkyWayNight } from "@/lib/astronomy/milky-way";
import type { City } from "@/lib/cities";
import { formatDate } from "@/lib/format-time";

import type { LiveSkyProps } from "../live-milky-way/live-sky";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖
const LiveSky = lazy<ComponentType<LiveSkyProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-milky-way/live-sky").catch(() => ({ default: () => null }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 92%, transparent)",
};
// 預留高度用的日期，寫出來幾乎最長
const LONG_DATE = new Date(Date.UTC(2000, 8, 30));

/** 從所選城市抬頭看到的銀河；特效開啟時可以轉頭，否則是從台北看的圖 */
export function MilkyWaySky({
  nights,
  index,
  city,
}: {
  nights: MilkyWayNight[];
  // 選到第幾晚
  index: number;
  city: City;
}) {
  const { t } = useTranslation(["milky-way", "cities", "common"]);
  const { locale } = useLocale();
  const captionRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();
  const [hasPlayed, setHasPlayed] = useState(false);
  if (effects === "on" && !hasPlayed) {
    setHasPlayed(true);
  }
  const longestCaption = [
    t("sky.live", {
      city: t(`cities:${city.id}`),
      date: formatDate(LONG_DATE, locale, "UTC"),
      time: "00:00",
      direction: t("common:directions.sw"),
    }),
    t("sky.kinds.earlier"),
    t("sky.hint"),
  ].join(locale === "en" ? " " : "");

  return (
    // 沒有圖就沒有意義，列印與 Markdown 版都略過
    <div data-md-skip className="print:hidden">
      <DeepSpace placement="middle">
        <figure aria-labelledby="sky-title" className="group/sky">
          <h2 id="sky-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("sky.title")}
          </h2>
          {/* @container-size 讓 1cqmin 剛好是圖的一個單位 */}
          <div
            style={MASK}
            className="@container-size relative left-1/2 mt-2 h-96 w-screen -translate-x-1/2 overflow-hidden sm:h-120 lg:h-144"
          >
            <picture>
              <source media="(width < 40rem)" srcSet="/milky-way/taipei-small.webp" />
              <img
                src="/milky-way/taipei.webp"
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
                <LiveSky nights={nights} index={index} city={city} captionRef={captionRef} />
              </Suspense>
            )}
          </div>
          <figcaption className="max-w-prose space-y-2 leading-relaxed text-pretty">
            {/* 靜態與即時的說明疊在一起，即時畫面出現時版面不動 */}
            <div className="grid *:[grid-area:1/1]">
              <p className="group-has-[canvas]/sky:invisible">{t("sky.still")}</p>
              {/* 以看不見的文字預留最長說明的高度，換日期時下方的版面也不移動；播放途中跑不動而改回靜態圖時也保留 */}
              <div
                ref={captionRef}
                className={cn(
                  "grid tabular-nums *:[grid-area:1/1]",
                  !(hasPlayed && effects === "slow") && "not-effects:hidden",
                )}
              >
                <span
                  aria-hidden
                  data-text={longestCaption}
                  className="invisible before:content-[attr(data-text)]"
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              <Trans
                t={t}
                i18nKey="sky.note"
                components={{ map: <SourceLink href="https://svs.gsfc.nasa.gov/4851/" /> }}
              />
            </p>
          </figcaption>
        </figure>
      </DeepSpace>
    </div>
  );
}
