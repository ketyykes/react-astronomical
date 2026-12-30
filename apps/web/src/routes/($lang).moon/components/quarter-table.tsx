import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { MoonDisc } from "@/components/moon-disc";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { MoonQuarterEvent } from "@/lib/astronomy/moon.server";
import type { City } from "@/lib/cities";
import { formatTime, getFormatter, getLocalDate } from "@/lib/format-time";

import { useDateLink } from "../use-date-link";

const PHASE_ANGLES = { new: 0, firstQuarter: 90, full: 180, lastQuarter: 270 };

/** 接下來兩個月的朔弦望，以及整年滿月的連結 */
export function QuarterTable({
  quarters,
  tonight,
  years,
  city,
}: {
  quarters: MoonQuarterEvent[];
  tonight: string;
  // 有整年滿月頁面的年份
  years: number[];
  city: City;
}) {
  const { t } = useTranslation(["moon", "sky", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const getDateLink = useDateLink(tonight);
  const dateFormatter = getFormatter(locale, {
    timeZone: city.timeZone,
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const weekdayFormatter = getFormatter(locale, { timeZone: city.timeZone, weekday: "short" });

  return (
    <ContentSection
      title={t("quarters.title")}
      note={t("quarters.note", { city: t(`cities:${city.id}`) })}
    >
      {/* 字級放大到放不下時，只捲動表格；留邊讓焦點框不被裁掉 */}
      <div className="relative -m-1 overflow-x-auto p-1">
        <table aria-label={t("quarters.title")} className="w-full text-left tabular-nums">
          <thead className="text-xs text-muted-foreground sm:text-sm">
            <tr className="border-b border-foreground *:pb-2 *:font-normal *:not-last:pr-3">
              <th scope="col">{t("quarters.phase")}</th>
              <th scope="col">{t("quarters.date")}</th>
              <th scope="col" className="text-right">
                {t("quarters.time")}
              </th>
            </tr>
          </thead>
          <tbody>
            {quarters.map(({ name, time }) => (
              <tr key={time.toISOString()} className="border-b *:py-3 *:not-last:pr-3">
                <th scope="row" className="font-bold">
                  <span className="flex items-center gap-3">
                    <MoonDisc
                      phaseAngle={PHASE_ANGLES[name]}
                      flipped={city.latitude < 0}
                      className="size-6"
                    />
                    <span className="first-letter:uppercase">{t(`sky:moonPhases.${name}`)}</span>
                  </span>
                </th>
                <td>
                  <Link
                    to={getDateLink(getLocalDate(time, city.timeZone))}
                    className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                  >
                    {dateFormatter.format(time)}
                  </Link>{" "}
                  <span className="block text-xs text-muted-foreground sm:inline">
                    {weekdayFormatter.format(time)}
                  </span>
                </td>
                <td className="text-right">
                  <time dateTime={time.toISOString()}>
                    {formatTime(time, locale, city.timeZone)}
                  </time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-6 flex flex-wrap items-center gap-x-4">
        <span className="max-sm:w-full">{t("quarters.years")}</span>{" "}
        {years.map((year) => (
          <Link
            key={year}
            to={getCityPath(`/moon/${year}`)}
            className="inline-flex min-h-11 items-center font-bold underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {t("quarters.year", { year })}
          </Link>
        ))}
      </p>
    </ContentSection>
  );
}
