import { cn } from "@react-astronomical/ui/lib/utils";
import { useRef } from "react";
import { Trans, useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { MilkyWayNight } from "@/lib/astronomy/milky-way";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime } from "@/lib/format-time";

import {
  getHorizon,
  getShownSky,
  placeDirection,
  SHOWN_KINDS,
  type ShownSky,
} from "../live-milky-way/milky-way-scene";
import { useLiveMilkyWay } from "../use-live-milky-way";

const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 92%, transparent)",
};
// 示意的遠山，0 是地平線；寬度足夠最寬的螢幕
const GROUND = `M-480 200${Array.from({ length: 65 }, (_, index) => {
  const x = index * 15 - 480;
  return `L${x} ${(-2.2 - Math.sin(x / 31) - 0.7 * Math.sin(x / 11 + 2)).toFixed(1)}`;
}).join("")}L480 200Z`;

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
  const stageRef = useRef<HTMLDivElement>(null);
  const shown = getShownSky(nights, index);
  const { isLive, isUnavailable, view, turn } = useLiveMilkyWay(stageRef, city, shown);
  const handlers = useTurnDrag(turn);
  const core = shown.core && placeDirection(view, shown.core);
  const time = new Date(shown.time);
  const describe = (kind: ShownSky["kind"]) =>
    [
      t("sky.live", {
        city: t(`cities:${city.id}`),
        date: formatDate(time, locale, city.timeZone),
        time: formatTime(time, locale, city.timeZone),
        direction: t(`common:directions.${getDirectionKey(view.azimuth)}`),
      }),
      t(`sky.kinds.${kind}`),
      t("sky.hint"),
    ].join(locale === "en" ? " " : "");

  return (
    // 沒有圖就沒有意義，列印與 Markdown 版都略過
    <div data-md-skip className="print:hidden">
      <DeepSpace isLive={isLive} placement="middle">
        <figure aria-labelledby="sky-title">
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
            <div ref={stageRef} className="absolute inset-0" />
            {isLive && (
              <>
                <svg
                  viewBox="-50 -50 100 100"
                  aria-hidden
                  className="absolute inset-0 size-full overflow-visible"
                >
                  <path
                    d={GROUND}
                    transform={`translate(0 ${getHorizon(view)})`}
                    className="fill-background"
                  />
                </svg>
                {core && (
                  <span
                    style={{
                      left: `calc(50% + ${core.x}cqmin)`,
                      top: `calc(50% + ${core.y}cqmin)`,
                    }}
                    className="absolute size-16 -translate-1/2 rounded-full border-2 border-dashed border-foreground"
                  >
                    <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 text-sm font-medium whitespace-nowrap [text-shadow:0_0_4px_var(--background),0_0_4px_var(--background)]">
                      {t("sky.core")}
                    </span>
                  </span>
                )}
                <div
                  {...handlers}
                  role="application"
                  aria-label={t("sky.label")}
                  tabIndex={0}
                  className="absolute inset-0 cursor-grab touch-pan-y touch-pinch-zoom -outline-offset-2 outline-ring select-none focus-visible:outline-2 active:cursor-grabbing"
                />
              </>
            )}
          </div>
          <figcaption className="max-w-prose space-y-2 leading-relaxed text-pretty">
            {/* 靜態與即時的說明疊在一起，即時畫面出現時版面不動 */}
            <div className="grid *:[grid-area:1/1]">
              <p className={cn(isLive && "invisible")}>{t("sky.still")}</p>
              <div
                className={cn(
                  "grid tabular-nums *:[grid-area:1/1]",
                  !isUnavailable && "not-effects:hidden",
                  !isLive && "invisible",
                )}
              >
                {/* 以看不見的文字預留最長說明的高度，換日期時下方的版面不移動 */}
                {SHOWN_KINDS.map((kind) => (
                  <span
                    key={kind}
                    aria-hidden
                    data-text={describe(kind)}
                    className="invisible before:content-[attr(data-text)]"
                  />
                ))}
                <p>{describe(shown.kind)}</p>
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
