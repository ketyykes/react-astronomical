import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { City } from "@/lib/cities";
import { formatDate } from "@/lib/format-time";

import type { Period, SunConstellation } from "../sun-constellations.server";

/** 一年經過的 13 個星座，從現在的開始，與占星的日期對照 */
export function ConstellationTable({
  constellations,
  isToday,
  city,
}: {
  constellations: SunConstellation[];
  isToday: boolean;
  city: City;
}) {
  const { t } = useTranslation(["zodiac", "sky", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  // 欄位窄，只在兩個日期之間換行；英文的月與日之間用不換行的空格
  const formatDay = (date: string) =>
    formatDate(new Date(date), locale, "UTC", "short").replace(" ", "\u00a0");
  const formatPeriod = ({ from, to }: Period) =>
    t("period", { from: formatDay(from), to: formatDay(to) });

  return (
    <ContentSection
      title={t("table.title")}
      note={t("table.note", { city: t(`cities:${city.id}`) })}
    >
      <table aria-label={t("table.title")} className="w-full table-fixed text-left tabular-nums">
        <thead className="text-xs text-muted-foreground sm:text-sm">
          <tr className="border-b border-foreground *:pb-2 *:align-bottom *:font-normal *:not-last:pr-3">
            <th scope="col" className="w-[34%] sm:w-[30%]">
              {t("table.constellation")}
            </th>
            <th scope="col">{t("table.dates")}</th>
            <th scope="col">{t("table.sign")}</th>
          </tr>
        </thead>
        <tbody>
          {constellations.map(({ id, from, to, days, sign }, index) => (
            <tr
              key={id}
              className="border-b text-sm break-keep *:py-3 *:align-top *:not-last:pr-3 sm:text-base"
            >
              <th scope="row" className="font-bold wrap-anywhere">
                <Link
                  to={getCityPath(`/constellations/${id}`)}
                  className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                >
                  {t(`sky:constellations.${id}`)}
                </Link>
                {index === 0 && (
                  <span className="block text-sm text-primary">
                    {t(isToday ? "table.now" : "table.selected")}
                  </span>
                )}
              </th>
              <td>
                {formatPeriod({ from, to })}
                <span className="block text-sm text-muted-foreground">
                  {t("table.days", { count: days })}
                </span>
              </td>
              <td>
                {sign && id !== "oph" ? (
                  <>
                    {formatPeriod(sign)}
                    <span className="block text-sm text-muted-foreground">{t(`signs.${id}`)}</span>
                  </>
                ) : (
                  t("table.noSign")
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ContentSection>
  );
}
