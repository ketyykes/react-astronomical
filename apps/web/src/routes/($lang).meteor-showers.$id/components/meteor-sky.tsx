import { cn } from "@react-astronomical/ui/lib/utils";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

import { DeepSpace } from "@/components/deep-space";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime } from "@/lib/format-time";

import { getStreakPath, HOUR_SECONDS, type MeteorHour } from "../live-meteors/meteor-hour";
import type { ShowerDetails } from "../shower-details.server";
import { useLiveMeteors } from "../use-live-meteors";

// 各級恆星的直徑，由亮到暗；畫面較短的一邊是 100
const STAR_DIAMETERS = [1.3, 1, 0.72, 0.5, 0.36];
// 星空的上下緣淡入區塊的底色
const MASK = {
  maskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 90%, transparent)",
};

// 示意的遠山，0 是地平線；寬度足夠最寬的螢幕
const GROUND = `M-400 100${Array.from({ length: 161 }, (_, index) => {
  const x = index * 5 - 400;
  const height = 2.2 + Math.sin(x / 31) + 0.7 * Math.sin(x / 11 + 2) + 0.3 * Math.sin(x / 4.3);
  return `L${x} ${(-height).toFixed(1)}`;
}).join("")}L400 100Z`;

/** 顆數最多的一小時：特效開啟時播放，否則把全部的流星疊在一張圖上 */
export function MeteorSky({
  best,
  hour,
  shower,
  city,
}: {
  best: NonNullable<ShowerDetails["best"]>;
  hour: MeteorHour;
  shower: ShowerDetails["shower"];
  city: City;
}) {
  const { t } = useTranslation(["meteors", "cities", "common"]);
  const { locale } = useLocale();
  const stageRef = useRef<HTMLDivElement>(null);
  const { isLive, isUnavailable } = useLiveMeteors(stageRef, hour);
  const moment = {
    city: t(`cities:${city.id}`),
    date: formatDate(best.time, locale, city.timeZone),
    time: formatTime(best.time, locale, city.timeZone),
    direction: t(`common:directions.${getDirectionKey(best.radiantAzimuth)}`),
    altitude: hour.altitude,
  };
  const values = { count: best.rate, seconds: HOUR_SECONDS };

  return (
    <DeepSpace isLive={isLive} placement="middle">
      <section aria-labelledby="meteor-hour-title" className="space-y-2">
        <h2 id="meteor-hour-title" className="text-2xl font-bold text-balance sm:text-3xl">
          {t("detail.hour.title")}
        </h2>
        <p className="max-w-prose leading-relaxed text-pretty">{t("detail.hour.view", moment)}</p>
        <figure>
          {/* @container-size 讓 1cqmin 剛好是圖的一個單位；還沒捲到時不排版，網頁的文字才不會變慢 */}
          <div
            style={MASK}
            className="@container-size relative left-1/2 h-96 w-screen -translate-x-1/2 overflow-hidden bg-background [content-visibility:auto] sm:h-120 lg:h-144 print:hidden"
          >
            <div ref={stageRef} className="absolute inset-0" />
            {/* 天邊比較亮 */}
            <div className="absolute inset-0 bg-linear-to-t from-constellation/30 to-transparent to-45%" />
            <svg
              viewBox="-50 -50 100 100"
              aria-hidden
              data-md-skip
              className="absolute inset-0 size-full overflow-visible"
            >
              <path
                d={hour.lines}
                strokeWidth="0.16"
                className="fill-none stroke-constellation/50"
              />
              <g className="fill-none stroke-star" strokeLinecap="round">
                {hour.stars.map((path, index) => (
                  <path key={STAR_DIAMETERS[index]} d={path} strokeWidth={STAR_DIAMETERS[index]} />
                ))}
              </g>
              {!isLive && (
                <g className="fill-star">
                  {hour.meteors.map((meteor) => (
                    <path
                      key={meteor.start}
                      d={getStreakPath(meteor)}
                      opacity={0.45 + 0.55 * meteor.brightness}
                    />
                  ))}
                </g>
              )}
              <path
                d={GROUND}
                transform={`translate(0 ${hour.horizon})`}
                className="fill-background"
              />
            </svg>
            <span
              style={{
                left: `calc(50% + ${hour.radiant.x}cqmin)`,
                top: `calc(50% + ${hour.radiant.y}cqmin)`,
              }}
              className="absolute size-3 -translate-1/2 rounded-full border border-dashed border-foreground"
            >
              <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 text-sm whitespace-nowrap">
                {t("detail.sky.radiant")}
              </span>
            </span>
          </div>
          <figcaption className="max-w-prose space-y-2 leading-relaxed text-pretty">
            {/* 靜態與即時的說明疊在一起，即時畫面出現時版面不動 */}
            <div className="grid *:[grid-area:1/1]">
              <p className={cn(isLive && "invisible")}>{t("detail.hour.still", values)}</p>
              <p
                data-md-skip
                className={cn(
                  "print:hidden",
                  !isUnavailable && "not-effects:hidden",
                  !isLive && "invisible",
                )}
              >
                {t("detail.hour.live", values)}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              {t("detail.hour.note", { speed: shower.speed })}
            </p>
          </figcaption>
        </figure>
      </section>
    </DeepSpace>
  );
}
