import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigationType } from "react-router";

import { SkyChartFigure } from "@/components/sky-chart/sky-chart";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { IssPass } from "@/lib/astronomy/iss-passes.server";
import type { ChartTrack, SkyChart } from "@/lib/astronomy/sky-chart.server";
import type { Tonight } from "@/lib/astronomy/tonight.server";
import type { City } from "@/lib/cities";
import { getDirectionKey } from "@/lib/direction";
import { formatDate, formatTime } from "@/lib/format-time";

import { getPassAnswer } from "../pass-text";
import { CHART_ID } from "../selected-pass";
import { useStation } from "../station-context";

/** 一次過境的路徑與最高點那一刻的星空；不是下一次過境時，先說明目前顯示的是哪一次 */
export function PassChart({
  pass,
  isNext,
  sky,
  moon,
  track,
  now,
  city,
}: {
  pass: IssPass;
  isNext: boolean;
  sky: SkyChart;
  moon: Tonight["moon"];
  track: ChartTrack;
  now: Date;
  city: City;
}) {
  const { t } = useTranslation(["iss", "common", "cities"]);
  const { locale } = useLocale();
  const station = useStation();
  const getCityPath = useCityPath();
  const { key, hash } = useLocation();
  const navigationType = useNavigationType();
  const containerRef = useRef<HTMLDivElement>(null);
  const moment = {
    date: formatDate(sky.time, locale, city.timeZone),
    time: formatTime(sky.time, locale, city.timeZone),
  };

  // 選取過境後，ScrollRestoration 會依網址的 # 捲到這裡，但不會移動焦點；上一頁、下一頁則維持原本的位置
  useEffect(() => {
    if (navigationType !== "POP" && hash === `#${CHART_ID}`) {
      containerRef.current?.focus({ preventScroll: true });
    }
  }, [key, hash, navigationType]);

  return (
    <div
      ref={containerRef}
      id={CHART_ID}
      role="group"
      aria-label={t(isNext ? "chart.next" : "chart.selected")}
      tabIndex={-1}
      className="scroll-mt-4 space-y-4 outline-offset-4 outline-ring focus-visible:outline-2"
    >
      {!isNext && (
        <div className="border-t border-foreground pt-4">
          <p className="max-w-prose leading-relaxed text-pretty">
            {getPassAnswer(t, { station: station.id, pass, now, city, locale, isSelected: true })}
          </p>
          <Link
            to={`${getCityPath(station.path)}#${CHART_ID}`}
            className="inline-flex h-11 items-center font-bold underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {t("chart.backToNext")}
          </Link>
        </div>
      )}
      <SkyChartFigure
        chart={sky}
        moon={moon}
        city={city}
        track={track}
        label={t("chart.label", {
          station: station.name,
          ...moment,
          city: t(`cities:${city.id}`),
          start: t(`common:directions.${getDirectionKey(pass.start.azimuth)}`),
          end: t(`common:directions.${getDirectionKey(pass.end.azimuth)}`),
        })}
        caption={t("chart.caption", moment)}
      />
    </div>
  );
}
