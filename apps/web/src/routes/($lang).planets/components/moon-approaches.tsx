import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { PlanetGlyph } from "@/components/planet-glyph";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { NextApproach } from "@/lib/astronomy/next-approaches.server";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";
import { formatFullDate, formatTime } from "@/lib/format-time";

/** 接下來幾次月亮靠近行星，日期連到那一刻的星圖；資料到 2035 年為止 */
export function MoonApproaches({ approaches, city }: { approaches: NextApproach[]; city: City }) {
  const { t } = useTranslation(["planets", "sky", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  if (approaches.length === 0) return null;

  return (
    <ContentSection
      title={t("approaches.title")}
      note={t("approaches.note", { city: t(`cities:${city.id}`) })}
    >
      <ol className="border-t border-foreground">
        {approaches.map(({ planet, time, moment, side, separation, illumination }) => (
          <li
            key={`${planet}-${time.toISOString()}`}
            className="grid grid-cols-[3rem_1fr] gap-x-3 border-b py-4 sm:grid-cols-[11rem_3rem_1fr] sm:gap-x-4"
          >
            <Link
              to={getCityPath(`/sky?${new URLSearchParams({ ...moment })}`)}
              className="col-start-2 w-fit text-sm tabular-nums underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2 sm:col-start-1 sm:leading-7"
            >
              <time dateTime={time.toISOString()}>
                {formatFullDate(time, locale, city.timeZone)}{" "}
                {formatTime(time, locale, city.timeZone)}
              </time>
            </Link>{" "}
            <span className="col-start-1 row-start-2 flex h-7 items-center justify-center sm:col-start-2 sm:row-start-1">
              <PlanetGlyph id={planet} className="size-6" />
            </span>
            <div className="col-start-2 min-w-0 sm:col-start-3 sm:row-start-1">
              <h3 className="text-lg font-bold">{t(`names.${planet}`)}</h3>
              <p className="mt-1 leading-relaxed text-pretty tabular-nums">
                {t(side === null ? "approaches.hidden" : "approaches.item", {
                  side: side && t(`sky:moonSides.${side}`),
                  separation: formatNumber(separation, locale, 1),
                  percent: Math.round(illumination * 100),
                })}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </ContentSection>
  );
}
