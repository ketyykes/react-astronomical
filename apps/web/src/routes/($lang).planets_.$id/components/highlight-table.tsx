import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { getNightDate } from "@/lib/astronomy/sky-time";
import type { TelescopePlanet } from "@/lib/astronomy/telescope-view.server";
import type { City } from "@/lib/cities";
import { formatNumber } from "@/lib/format-number";
import { getFormatter } from "@/lib/format-time";

import type { Highlight } from "../planet-details.server";

// 兩次衝平均相隔的天數，由公轉週期計算
const SYNODIC_DAYS = { jupiter: 399, saturn: 378, uranus: 370, neptune: 367 };

/** 接下來幾次衝或大距，看不看得到以所選城市為準 */
export function HighlightTable({
  id,
  highlights,
  city,
}: {
  id: TelescopePlanet;
  highlights: Highlight[];
  city: City;
}) {
  const { t } = useTranslation(["planet-pages", "planets", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const isInner = id === "mercury" || id === "venus";
  const kind = isInner ? "elongation" : "opposition";
  const planet = t(`planets:names.${id}`);
  const note = [
    isInner
      ? t("highlights.elongation.note", { planet })
      : t("highlights.opposition.note", { planet, days: SYNODIC_DAYS[id] }),
    t("highlights.local", { city: t(`cities:${city.id}`) }),
  ].join(locale === "en" ? " " : "");
  const title = t(`highlights.${kind}.title`);
  const dateFormatter = getFormatter(locale, {
    timeZone: city.timeZone,
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const degrees = (value: number) =>
    t("highlights.degrees", { value: formatNumber(value, locale, 0) });

  // 中間兩欄依行星不同
  function getColumns(event: Highlight): [string, string] {
    const diameter = t("highlights.arcsec", { value: formatNumber(event.diameter, locale, 1) });
    if (event.type === "elongation") {
      return [t(`highlights.sessions.${event.direction}`), degrees(event.separation)];
    }
    if (id === "saturn") return [degrees(Math.abs(event.axisTilt)), diameter];
    return [formatNumber(event.magnitude, locale, 1), diameter];
  }

  function getHeadings(): [string, string] {
    if (isInner) return [t("highlights.session"), t("highlights.separation")];
    return [
      id === "saturn" ? t("highlights.ringTilt") : t("highlights.magnitude"),
      t("highlights.diameter"),
    ];
  }

  return (
    <ContentSection title={title} note={note}>
      {/* 字級放大到放不下時，只捲動表格 */}
      <div className="relative overflow-x-auto">
        <table aria-label={title} className="w-full text-left tabular-nums">
          <thead className="text-xs text-muted-foreground sm:text-sm">
            <tr className="border-b border-foreground *:pb-2 *:align-bottom *:font-normal *:break-keep *:not-last:pr-1.5 sm:*:not-last:pr-3">
              <th scope="col">{t("highlights.date")}</th>
              {getHeadings().map((heading) => (
                <th key={heading} scope="col">
                  {heading}
                </th>
              ))}
              <th scope="col">{t("highlights.altitude")}</th>
            </tr>
          </thead>
          <tbody>
            {highlights.map((event) => {
              const night = getNightDate(event.date.getTime(), city.timeZone);
              const columns = getColumns(event);
              return (
                <tr
                  key={event.time.toISOString()}
                  className="h-14 border-b text-sm *:not-last:pr-1.5 sm:text-base sm:*:not-last:pr-3"
                >
                  <th scope="row" className="font-bold whitespace-nowrap">
                    <Link
                      to={getCityPath(`/planets/${id}?date=${night}`)}
                      className="inline-flex min-h-11 items-center underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                    >
                      <time dateTime={event.date.toISOString()}>
                        {dateFormatter.format(event.date)}
                      </time>
                    </Link>
                  </th>
                  <td>{columns[0]}</td>
                  <td>{columns[1]}</td>
                  <td className={event.view.isVisible ? undefined : "text-muted-foreground"}>
                    {event.view.isVisible ? degrees(event.view.altitude) : t("highlights.hidden")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </ContentSection>
  );
}
