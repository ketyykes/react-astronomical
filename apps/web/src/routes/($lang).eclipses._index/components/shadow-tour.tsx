import { type ComponentType, lazy, Suspense, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import earthUrl from "@/assets/earth/day.webp";
import { DeepSpace } from "@/components/deep-space";
import { useCityPath } from "@/hooks/use-city-path";
import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatDate, formatFullDate } from "@/lib/format-time";

import type { LiveTourProps } from "../shadow-tour/live-tour";
import { TourControls } from "../shadow-tour/tour-controls";
import type { TotalEclipse } from "../shadow-tour/tour-scene";
import { useStatusText } from "../shadow-tour/use-status-text";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持世界地圖，也收起替控制項預留的高度
const LiveTour = lazy<ComponentType<LiveTourProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../shadow-tour/live-tour").catch(() => ({
    default: () => <span hidden data-unavailable />,
  }));
});

/** 接下來的日全食經過哪裡；特效開啟時跟著月影飛過地球，否則是畫出全部全食帶的世界地圖 */
export function ShadowTour({ eclipses, city }: { eclipses: TotalEclipse[]; city: City }) {
  const { t } = useTranslation("eclipses");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const getStatus = useStatusText(city);
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();
  // 寫出來最長的時刻：英文是九月，中文是兩位數的月份
  const longestDate = new Date(Date.UTC(2027, locale === "en" ? 8 : 11, 28, 12));

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="tour-title" className="group/tour">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="tour-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("tour.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">{t("tour.intro")}</p>
        </div>
        <div
          data-md-skip
          className="relative left-1/2 mt-4 h-112 w-screen -translate-x-1/2 overflow-hidden max-lg:not-effects:h-[50vw] max-lg:group-has-data-unavailable/tour:h-[50vw] lg:h-160 print:hidden"
        >
          {/* 即時畫面淡入之後才收起來 */}
          <div className="absolute inset-0 m-auto aspect-2/1 w-full max-w-7xl group-has-[canvas]/tour:invisible group-has-[canvas]/tour:transition-[visibility] group-has-[canvas]/tour:duration-1000">
            <img
              src={earthUrl}
              alt=""
              width={3072}
              height={1536}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 size-full brightness-50"
            />
            <svg
              viewBox="0 0 720 360"
              role="img"
              aria-label={t("tour.map", { number: eclipses.length })}
              className="absolute inset-0 size-full"
            >
              {eclipses.map(({ slug, track }) => (
                <path
                  key={slug}
                  data-testid="tour-track"
                  d={track}
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                  className="fill-none stroke-planet stroke-3"
                />
              ))}
            </svg>
            {eclipses.map(({ slug, elements, yearAt }) => (
              <span
                key={slug}
                aria-hidden
                // 字級放大時，靠邊的年份也不會被切掉
                style={{
                  left: `clamp(1.4em, ${yearAt.x / 7.2}%, 100% - 1.4em)`,
                  top: `${yearAt.y / 3.6}%`,
                }}
                className="absolute -translate-1/2 text-xs font-bold tabular-nums [text-shadow:0_0_3px_#000,0_0_3px_#000] sm:text-base"
              >
                {elements.peak.slice(0, 4)}
              </span>
            ))}
          </div>
          {effects === "on" && (
            <Suspense>
              <LiveTour controlsRef={controlsRef} eclipses={eclipses} city={city} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並以看不見的控制項預留高度，換過去時版面不動 */}
        <div data-md-skip className="mt-2 grid grid-cols-1 *:[grid-area:1/1] print:hidden">
          <p className="leading-relaxed text-pretty group-has-[canvas]/tour:invisible">
            {t("tour.still")}
          </p>
          <div
            ref={controlsRef}
            className="grid grid-cols-1 not-effects:hidden group-has-data-unavailable/tour:hidden *:[grid-area:1/1]"
          >
            <div aria-hidden inert className="invisible">
              <TourControls
                eclipses={eclipses}
                index={0}
                progress={0}
                isPlaying={false}
                status={getStatus(`${formatDate(longestDate, locale, "UTC")} 00:00`, 12_000)}
                isSpacer
              />
            </div>
          </div>
        </div>
        <ol className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {eclipses.map(({ slug, elements, regions }) => (
            <li key={slug} className="border-t pt-3">
              <Link
                to={getCityPath(`/eclipses/${slug}`)}
                className="font-bold underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              >
                {formatFullDate(new Date(elements.peak), locale, "UTC")}
              </Link>
              <p className="mt-1 text-sm leading-relaxed text-pretty">{regions}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("tour.note")}
        </p>
      </section>
    </DeepSpace>
  );
}
