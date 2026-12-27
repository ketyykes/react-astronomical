import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { MoonDisc } from "@/components/moon-disc";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatDate, getLocalDate } from "@/lib/format-time";
import { roundToHour } from "@/lib/meteor-format";

import type { PeakForecast } from "../shower-details.server";

/** 未來幾年的極大日期與月光，方便提早挑選適合的年份 */
export function PeakForecasts({ forecasts, city }: { forecasts: PeakForecast[]; city: City }) {
  const { t } = useTranslation(["meteors", "cities"]);
  const { locale } = useLocale();

  const rows = forecasts.map(({ peak, illumination, phaseAngle }) => {
    const time = roundToHour(peak);
    return {
      time,
      year: getLocalDate(time, city.timeZone).slice(0, 4),
      percent: Math.round(illumination * 100),
      phaseAngle,
    };
  });
  const [darkest] = [...rows].sort((a, b) => a.percent - b.percent);

  return (
    <ContentSection
      title={t("detail.forecast.title")}
      note={t("detail.forecast.note", {
        from: rows[0].year,
        to: rows.at(-1)!.year,
        year: darkest.year,
        percent: darkest.percent,
      })}
    >
      <table aria-label={t("detail.forecast.title")} className="w-full text-left tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-3">
            <th scope="col">{t("detail.forecast.year")}</th>
            <th scope="col">{t("detail.forecast.date", { city: t(`cities:${city.id}`) })}</th>
            <th scope="col">{t("detail.forecast.moon")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ time, year, percent, phaseAngle }) => (
            <tr key={year} className="border-b *:py-3 *:not-last:pr-3">
              <th scope="row" className="font-normal">
                {year}
              </th>
              <td>
                <time dateTime={time.toISOString()}>{formatDate(time, locale, city.timeZone)}</time>
              </td>
              <td>
                <span className="flex items-center gap-3">
                  <MoonDisc
                    phaseAngle={phaseAngle}
                    flipped={city.latitude < 0}
                    className="size-6"
                  />
                  {percent}%
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ContentSection>
  );
}
