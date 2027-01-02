import { type ComponentType, lazy, Suspense, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { SourceLink } from "@/components/source-link";
import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import { METEOR_SHOWERS } from "@/lib/astronomy/meteor-showers";
import type { City } from "@/lib/cities";
import { formatDate, formatFullDate } from "@/lib/format-time";

import type { LiveStreamsProps } from "../live-streams/live-streams";
import { StreamControls } from "../live-streams/stream-controls";
import { getStreamPeaks } from "../live-streams/stream-times";
import { useStreamText } from "../live-streams/use-stream-text";
import type { UpcomingShower } from "../upcoming-showers.server";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖，也收起替控制項預留的高度
const LiveStreams = lazy<ComponentType<LiveStreamsProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../live-streams/live-streams").catch(() => ({
    default: () => <span hidden data-unavailable />,
  }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)",
};

/** 地球一年穿過哪些彗星留下的塵埃；特效開啟時可以播放、換視角與轉動，否則是英仙座流星雨那天的圖 */
export function MeteorStreams({ showers, city }: { showers: UpcomingShower[]; city: City }) {
  const { t } = useTranslation("meteors");
  const { locale } = useLocale();
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();
  const peaks = getStreamPeaks(showers);
  const { getAllTexts } = useStreamText(peaks);

  /** 寫出來最長的日期，用來預留高度：英文是九月，中文是兩位數的月份 */
  function getLongestDate(): number {
    const getLength = (time: number) =>
      formatFullDate(new Date(time), locale, city.timeZone).length;
    const [september, december] = [8, 11].map((month) => Date.UTC(2027, month, 28, 12));
    return getLength(september) > getLength(december) ? september : december;
  }

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="streams-title" className="group/streams">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="streams-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("streams.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">{t("streams.answer")}</p>
        </div>
        <div
          data-md-skip
          style={MASK}
          className="relative left-1/2 mt-2 h-112 w-screen -translate-x-1/2 overflow-hidden lg:h-160 print:hidden"
        >
          <picture>
            <source media="(width < 28rem)" srcSet="/meteor-showers/streams-small.webp" />
            <img
              src="/meteor-showers/streams.webp"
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
              <LiveStreams controlsRef={controlsRef} peaks={peaks} city={city} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並以看不見的控制項預留高度，換過去時版面不動 */}
        <div data-md-skip className="mt-2 grid grid-cols-1 *:[grid-area:1/1] print:hidden">
          <p className="leading-relaxed text-pretty group-has-[canvas]/streams:invisible">
            {t("streams.still")}
          </p>
          <div
            ref={controlsRef}
            className="grid grid-cols-1 not-effects:hidden group-has-data-unavailable/streams:hidden *:[grid-area:1/1]"
          >
            <div aria-hidden inert className="invisible">
              <StreamControls
                peaks={peaks}
                city={city}
                time={getLongestDate()}
                mode="far"
                isPlaying={false}
                spaceFor={getAllTexts()}
              />
            </div>
          </div>
        </div>
        <ul className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {peaks.map(({ id, time }) => (
            <li key={id} className="border-t pt-3">
              <h3 className="font-bold">{t(`names.${id}`)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-pretty">
                {t("streams.item", {
                  date: formatDate(new Date(time), locale, city.timeZone),
                  parent: t(`detail.parents.${id}`),
                  speed: METEOR_SHOWERS.find((shower) => shower.id === id)!.speed,
                })}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          <Trans
            t={t}
            i18nKey="streams.note"
            components={{
              sbdb: <SourceLink href="https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html" />,
            }}
          />
        </p>
      </section>
    </DeepSpace>
  );
}
