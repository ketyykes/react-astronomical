import { type ComponentType, lazy, Suspense, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";

import moonEdge from "@/assets/moon/edge.webp";
import { DeepSpace } from "@/components/deep-space";
import { useEffects } from "@/hooks/use-effects";
import { useLocale } from "@/hooks/use-locale";
import { usePlayback } from "@/hooks/use-playback";
import { formatNumber } from "@/lib/format-number";
import { formatFullDate } from "@/lib/format-time";

import { LineupControls } from "./lineup-controls";
import type { LiveLineupProps } from "./live-lineup";
import { getLook, getPeaks, LOOK_DAYS, PLANET_IDS, type PlanetLooks } from "./planet-looks";
import { PlanetStill } from "./planet-still";

// 頁面載入完才下載，不和內容搶頻寬；下載失敗時維持靜態圖
const LiveLineup = lazy<ComponentType<LiveLineupProps>>(async () => {
  if (document.readyState !== "complete") {
    await new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  }
  return import("./live-lineup").catch(() => ({ default: () => null }));
});

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 8%, #000 88%, transparent)",
};
const DAY = 86_400_000;
// 播放時每秒幾天
const DAYS_PER_SECOND = 14;
// 月球平均的視直徑（角秒）：半徑 1737.4 公里、距離 38.44 萬公里
const MOON_ARCSEC = 1865;

/** 七顆行星以同一個比例並排，襯著同比例的月球邊緣；特效開啟時可以快轉一年 */
export function PlanetLineup({
  looks,
  start,
  timeZone,
}: {
  looks: PlanetLooks;
  // 第 0 天的時刻
  start: Date;
  timeZone: string;
}) {
  const { t } = useTranslation("planets");
  const { locale } = useLocale();
  const controlsRef = useRef<HTMLDivElement>(null);
  const effects = useEffects();
  const playback = usePlayback({
    start: 0,
    end: LOOK_DAYS,
    opening: 0,
    openingEnd: 0,
    getRate: () => DAYS_PER_SECOND,
  });
  // 特效關閉時是第 0 天的靜態圖
  const day = effects === "on" ? Math.round(playback.value) : 0;
  const peaks = useMemo(() => getPeaks(looks), [looks]);

  const getDateText = (value: number) =>
    formatFullDate(new Date(start.getTime() + value * DAY), locale, timeZone);
  const getSizeText = (value: number) =>
    t("lineup.size", { value: formatNumber(value, locale, 1) });
  const first = PLANET_IDS.map((id) => ({ id, size: getLook(looks, id, 0).diameter }));
  first.sort((a, b) => b.size - a.size);
  const [largest, smallest] = [first[0], first.at(-1)!];

  return (
    <DeepSpace placement="middle">
      <section aria-labelledby="lineup-title" className="group/lineup">
        <div className="grid grid-cols-1 gap-x-12 gap-y-4 lg:grid-cols-[5fr_7fr]">
          <h2 id="lineup-title" className="text-2xl font-bold text-balance sm:text-3xl">
            {t("lineup.title")}
          </h2>
          <p className="max-w-prose leading-relaxed text-pretty">
            {t("lineup.answer", {
              date: getDateText(0),
              largest: t(`names.${largest.id}`),
              largestSize: getSizeText(largest.size),
              smallest: t(`names.${smallest.id}`),
              smallestSize: getSizeText(smallest.size),
              ratio: formatNumber(MOON_ARCSEC / largest.size, locale, 0),
            })}
          </p>
        </div>
        {/* --arcsec 是一角秒的長度：每顆行星的位置寬 70 角秒，窄螢幕排成兩列，最寬 6rem，第二列才不會碰到月球 */}
        <div
          style={MASK}
          className="relative left-1/2 mt-2 h-112 w-screen -translate-x-1/2 overflow-hidden [--arcsec:calc(min(100vw/4,6rem)/70)] sm:[--arcsec:calc(min(100vw,100rem)/7/70)] lg:h-160 print:hidden"
        >
          <img
            src={moonEdge}
            alt=""
            width={3000}
            height={630}
            loading="lazy"
            decoding="async"
            className="absolute top-[72%] left-1/2 h-auto w-[calc(1000*var(--arcsec))] max-w-none -translate-x-1/2 sm:top-[58%]"
          />
          <ul
            data-md-skip
            className="absolute top-[6%] left-1/2 grid w-[calc(280*var(--arcsec))] -translate-x-1/2 grid-cols-4 gap-y-2 text-center sm:top-[14%] sm:w-[calc(490*var(--arcsec))] sm:grid-cols-7"
          >
            {PLANET_IDS.map((id) => (
              <li key={id}>
                <div
                  data-planet
                  className="aspect-square w-full group-has-[canvas]/lineup:invisible"
                >
                  <PlanetStill id={id} look={getLook(looks, id, 0)} />
                </div>
                <p className="leading-tight font-bold">{t(`names.${id}`)}</p>
                <p className="text-sm tabular-nums">
                  {getSizeText(getLook(looks, id, day).diameter)}
                </p>
              </li>
            ))}
          </ul>
          {effects === "on" && (
            <Suspense>
              <LiveLineup
                looks={looks}
                peaks={peaks}
                day={day}
                date={getDateText(day)}
                playback={playback}
                controlsRef={controlsRef}
              />
            </Suspense>
          )}
        </div>
        {/* 靜態與即時的說明疊在一起，並以看不見的控制項預留高度，換過去時版面不動 */}
        <div
          data-md-skip
          className="mt-2 grid grid-cols-1 leading-relaxed text-pretty *:[grid-area:1/1] print:hidden"
        >
          <p className="group-has-[canvas]/lineup:invisible">{t("lineup.still")}</p>
          <div
            ref={controlsRef}
            className="grid grid-cols-1 not-effects:hidden group-has-data-unavailable/lineup:hidden *:[grid-area:1/1]"
          >
            <div aria-hidden inert className="invisible">
              <LineupControls date={getDateText(0)} day={0} peaks={peaks} isPlaying={false} />
            </div>
          </div>
        </div>
        <p className="mt-6 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground print:hidden">
          {t("lineup.note")}
        </p>
      </section>
    </DeepSpace>
  );
}
