import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { getTimePrecision, hasWideRange } from "@/lib/asteroids/asteroid";
import { type LargeApproach, LARGE_APPROACHES_CHECKED_ON } from "@/lib/asteroids/large-approaches";
import { getFormatter } from "@/lib/format-time";

import { formatDiameter, formatLunar, PAGE_TIME_ZONES } from "../asteroid-format";
import { getJplUrl, SOURCES } from "../sources";

const APOPHIS = "99942";
const NEXT_LARGE = "1999 AN10";

/** 2036 年以前的大型掠過，誤差大的只寫範圍；1999 AN10 還沒過去時，先說台灣看不看得到 */
export function LargeApproaches({ approaches }: { approaches: LargeApproach[] }) {
  const { t } = useTranslation("asteroids");
  const { locale } = useLocale();
  if (approaches.length === 0) return null;
  // 英文用短月份，320px 才放得下四欄
  const formatter = getFormatter(locale, {
    timeZone: PAGE_TIME_ZONES[locale],
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const formatDay = (date: Date) => formatter.format(date);

  return (
    <ContentSection
      title={t("large.title")}
      note={t("large.note", { date: formatDay(new Date(LARGE_APPROACHES_CHECKED_ON)) })}
    >
      {approaches.some(({ designation }) => designation === NEXT_LARGE) && (
        <p className="mb-6 max-w-prose text-lg leading-relaxed text-pretty">
          <Trans
            t={t}
            i18nKey="large.next"
            components={{ horizons: <SourceLink href={SOURCES.horizons} /> }}
          />
        </p>
      )}
      {/* 字級放大到放不下時，只捲動表格 */}
      <div className="relative -m-1 overflow-x-auto p-1">
        <table aria-label={t("large.title")} className="w-full text-left text-pretty tabular-nums">
          <thead className="text-sm text-muted-foreground">
            <tr className="border-b border-foreground *:pb-2 *:align-bottom *:font-normal *:not-last:pr-3">
              <th scope="col">{t("large.name")}</th>
              <th scope="col">{t("large.date")}</th>
              <th scope="col">{t("large.distance")}</th>
              <th scope="col">{t("large.size")}</th>
            </tr>
          </thead>
          <tbody>
            {approaches.map((approach) => {
              const { designation, time, distanceKm, diameterMeters } = approach;
              const isDayOnly = getTimePrecision(approach) === "day";
              const date = formatDay(new Date(time));
              return (
                <tr
                  key={designation}
                  className="border-b text-sm *:py-3 *:align-baseline *:not-last:pr-3 sm:text-base"
                >
                  <th scope="row">
                    {designation === APOPHIS ? (
                      <a
                        href="#apophis"
                        className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                      >
                        {t("large.apophis")}
                      </a>
                    ) : (
                      <SourceLink href={getJplUrl(designation)}>{designation}</SourceLink>
                    )}
                  </th>
                  <td className="whitespace-nowrap">
                    <time dateTime={time}>{isDayOnly ? t("large.around", { date }) : date}</time>
                  </td>
                  <td className="whitespace-nowrap">
                    {t("large.lunar", {
                      value: hasWideRange(distanceKm)
                        ? t("list.range", {
                            min: formatLunar(distanceKm.min),
                            max: formatLunar(distanceKm.max),
                          })
                        : formatLunar(distanceKm.nominal),
                    })}
                  </td>
                  <td>
                    {diameterMeters.min === diameterMeters.max
                      ? t("large.about", { size: diameterMeters.min })
                      : formatDiameter(t, diameterMeters)}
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
