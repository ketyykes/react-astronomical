import { type RefObject, useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { useLocale } from "@/hooks/use-locale";
import { useTurnDrag } from "@/hooks/use-turn-drag";
import type { MilkyWayNight } from "@/lib/astronomy/milky-way";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime } from "@/lib/format-time";
import { placeDirection } from "@/lib/live-sky/view-direction";

import { FOCAL, getHorizon, getShownSky } from "./milky-way-scene";
import { useLiveMilkyWay } from "./use-live-milky-way";

// 示意的遠山，0 是地平線；寬度足夠最寬的螢幕
const GROUND = `M-480 200${Array.from({ length: 65 }, (_, index) => {
  const x = index * 15 - 480;
  return `L${x} ${(-2.2 - Math.sin(x / 31) - 0.7 * Math.sin(x / 11 + 2)).toFixed(1)}`;
}).join("")}L480 200Z`;

export interface LiveSkyProps {
  nights: MilkyWayNight[];
  // 選到第幾晚
  index: number;
  city: City;
  captionRef: RefObject<HTMLElement | null>;
}

/** 蓋在靜態圖上、可以轉頭的銀河；說明放進 captionRef。程式較大，頁面載入完才下載 */
export default function LiveSky({ nights, index, city, captionRef }: LiveSkyProps) {
  const { t } = useTranslation(["milky-way", "cities", "common"]);
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const shown = getShownSky(nights, index);
  const { isLive, view, turn } = useLiveMilkyWay(stageRef, city, shown);
  const handlers = useTurnDrag(turn);
  const core = shown.core && placeDirection(view, shown.core, FOCAL);
  const time = new Date(shown.time);

  return (
    <>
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
          {createPortal(
            <p>
              {[
                t("sky.live", {
                  city: t(`cities:${city.id}`),
                  date: formatDate(time, locale, city.timeZone),
                  time: formatTime(time, locale, city.timeZone),
                  direction: t(`common:directions.${getDirectionKey(view.azimuth)}`),
                }),
                t(`sky.kinds.${shown.kind}`),
                t("sky.hint"),
              ].join(locale === "en" ? " " : "")}
            </p>,
            captionRef.current!,
          )}
        </>
      )}
    </>
  );
}
