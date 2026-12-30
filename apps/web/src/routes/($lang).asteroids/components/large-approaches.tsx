import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { getTimePrecision, hasWideRange } from "@/lib/asteroids/asteroid";
import { type LargeApproach, LARGE_APPROACHES_CHECKED_ON } from "@/lib/asteroids/large-approaches";
import { formatFullDate } from "@/lib/format-time";

import { formatDiameter, formatLunar, PAGE_TIME_ZONES } from "../asteroid-format";
import { getJplUrl, SOURCES } from "../sources";

const APOPHIS = "99942";
const NEXT_LARGE = "1999 AN10";

/** 2036 年以前的大型掠過，誤差大的只寫範圍；1999 AN10 還沒過去時，先說台灣看不看得到 */
export function LargeApproaches({ approaches }: { approaches: LargeApproach[] }) {
  const { t } = useTranslation("asteroids");
  const { locale } = useLocale();
  if (approaches.length === 0) return null;
  const formatDay = (time: string) =>
    formatFullDate(new Date(time), locale, PAGE_TIME_ZONES[locale]);

  return (
    <ContentSection
      title={t("large.title")}
      note={t("large.note", { date: formatDay(LARGE_APPROACHES_CHECKED_ON) })}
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
      <ul className="border-t border-foreground">
        {approaches.map((approach) => {
          const { designation, time, distanceKm, diameterMeters } = approach;
          const isDayOnly = getTimePrecision(approach) === "day";
          const distance = hasWideRange(distanceKm)
            ? t("list.range", {
                min: formatLunar(distanceKm.min),
                max: formatLunar(distanceKm.max),
              })
            : formatLunar(distanceKm.nominal);
          return (
            <li
              key={designation}
              className="grid gap-x-6 border-b py-3 tabular-nums sm:grid-cols-[11rem_minmax(0,1fr)]"
            >
              <time dateTime={time} className="text-sm text-muted-foreground sm:pt-0.5">
                {isDayOnly ? t("large.around", { date: formatDay(time) }) : formatDay(time)}
              </time>
              <div>
                <h3 className="font-bold">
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
                </h3>
                <p className="mt-0.5 flex flex-wrap gap-x-6">
                  <span>{t("large.distance", { value: distance })} </span>
                  <span>
                    {t("large.size", {
                      size:
                        diameterMeters.min === diameterMeters.max
                          ? t("large.about", { size: diameterMeters.min })
                          : formatDiameter(t, diameterMeters),
                    })}
                  </span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </ContentSection>
  );
}
