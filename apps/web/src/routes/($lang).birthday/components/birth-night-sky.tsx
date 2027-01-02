import { type ComponentType, lazy, Suspense, useRef } from "react";
import { useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import type { BirthdayStarId } from "@/lib/astronomy/birthday-stars";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatTime } from "@/lib/format-time";

import type { BirthNight } from "../birth-night/birth-night.server";
import type { LiveNightProps } from "../birth-night/live-night";
import { NightControls } from "../birth-night/night-controls";
import { NightOverlay } from "../birth-night/night-overlay";
import { MOON_SCALE } from "../birth-night/night-scene";
import { useHighlightName } from "../birth-night/use-highlight-name";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態畫面
const LiveNight = lazy<ComponentType<LiveNightProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("../birth-night/live-night").catch(() => ({ default: () => null }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 92%, transparent)",
};
// 各級星星的直徑，由亮到暗
const STAR_WIDTHS = [1.3, 0.9, 0.65, 0.45];

/** 從出生的城市抬頭看的那一晚；特效開啟時由日落播放並可以轉頭，否則是星圖那一刻的靜態畫面 */
export function BirthNightSky({
  night,
  starId,
  city,
}: {
  night: BirthNight;
  starId: BirthdayStarId;
  city: City;
}) {
  const { t } = useTranslation(["birthday", "cities", "common"]);
  const { locale } = useLocale();
  const getName = useHighlightName(starId);
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();
  const { frame, chartTime, view, highlights, isStarInView, still } = night;
  const formatMoment = (time: number) => formatTime(new Date(time), locale, city.timeZone);
  const getDirection = (azimuth: number) => t(`common:directions.${getDirectionKey(azimuth)}`);
  const star = highlights.find(({ id }) => id === "star");

  function getStarText() {
    if (!star) return t("night.noStar", { star: t(`stars.${starId}`) });
    if (isStarInView) return t("night.circledStar", { star: t(`stars.${starId}`) });
    return t("night.laterStar", { star: t(`stars.${starId}`), time: formatMoment(star.time) });
  }

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="night-title" className="group/night">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="night-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("night.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">
            {[
              t("night.answer", {
                city: t(`cities:${city.id}`),
                sunset: formatMoment(frame.start),
                sunrise: formatMoment(frame.end),
              }),
              getStarText(),
            ].join(locale === "en" ? " " : "")}
          </p>
        </div>
        {/* @container-size 讓 1cqmin 剛好是圖的一個單位 */}
        <div
          data-md-skip
          style={MASK}
          className="@container-size relative left-1/2 mt-2 h-112 w-screen -translate-x-1/2 overflow-hidden lg:h-160 print:hidden"
        >
          <div className="absolute inset-0 bg-[linear-gradient(#0a1024,#101b38_60%,#22345a)] group-has-[canvas]/night:invisible">
            <svg
              viewBox="-50 -50 100 100"
              aria-hidden
              className="absolute inset-0 size-full overflow-visible"
            >
              <path d={still.lines} className="fill-none stroke-foreground/25" strokeWidth=".22" />
              <g className="fill-none stroke-foreground" strokeLinecap="round">
                {still.stars.map((path, index) => (
                  <path key={STAR_WIDTHS[index]} d={path} strokeWidth={STAR_WIDTHS[index]} />
                ))}
              </g>
            </svg>
            <NightOverlay
              night={night}
              starId={starId}
              time={chartTime}
              view={view}
              names={still.names}
              isStill
            />
          </div>
          {effects === "on" && (
            <Suspense>
              <LiveNight night={night} starId={starId} city={city} controlsRef={controlsRef} />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並以看不見的控制項預留高度，換過去時版面不動 */}
        <div
          data-md-skip
          className="mt-3 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1] print:hidden"
        >
          <p className="group-has-[canvas]/night:invisible">
            {t("night.still", {
              time: formatMoment(chartTime),
              direction: getDirection(view.azimuth),
            })}
          </p>
          <div
            ref={controlsRef}
            className="grid grid-cols-1 not-effects:hidden group-has-data-unavailable/night:hidden *:[grid-area:1/1]"
          >
            <div aria-hidden inert className="invisible">
              <NightControls
                night={night}
                starId={starId}
                city={city}
                time={chartTime}
                view={view}
              />
            </div>
          </div>
        </div>
        <h3 className="mt-8 text-lg font-bold">{t("night.when")}</h3>
        {highlights.length > 0 && (
          <dl className="mt-3 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            {highlights.map(({ id, time, azimuth, altitude }) => (
              <div key={id} className="border-t pt-3">
                <dt className="font-bold">{getName(id)}</dt>
                <dd className="mt-1 leading-relaxed text-pretty tabular-nums">
                  {t("night.highest", {
                    time: formatMoment(time),
                    direction: getDirection(azimuth),
                    altitude: Math.round(altitude),
                  })}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("night.note", { scale: MOON_SCALE })}
        </p>
      </section>
    </DeepSpace>
  );
}
