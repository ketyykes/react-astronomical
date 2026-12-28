import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { YearEvent } from "@/lib/astronomy/year-events.server";
import type { City } from "@/lib/cities";
import { formatDate } from "@/lib/format-time";

import { getEventName, getHighlightText, TEXT_NAMESPACES } from "../event-text";

/** 這一年最值得看的幾項，各附一句原因與時間 */
export function Highlights({
  year,
  events,
  city,
}: {
  year: number;
  events: YearEvent[];
  city: City;
}) {
  const { t } = useTranslation(TEXT_NAMESPACES);
  const { locale } = useLocale();
  const getCityPath = useCityPath();

  return (
    <ContentSection
      title={t("calendar:highlights.title", { year })}
      note={t("calendar:highlights.note")}
    >
      <ol className="border-t border-foreground">
        {events.map((event) => (
          <li key={event.id} className="border-b">
            <Link
              to={getCityPath(event.path)}
              className="group grid gap-x-6 gap-y-1 py-4 outline-ring focus-visible:outline-2 sm:grid-cols-[7rem_1fr] print:grid-cols-[4rem_1fr] print:gap-y-0 print:py-0.5"
            >
              <time
                dateTime={event.date}
                className="whitespace-nowrap text-muted-foreground tabular-nums sm:text-xl sm:leading-7 sm:text-foreground print:text-[8pt] print:leading-tight"
              >
                {formatDate(event.begin, locale, city.timeZone, "short")}
              </time>{" "}
              <span className="grid gap-y-1 print:block print:text-[8pt] print:leading-tight">
                <span className="text-lg font-bold underline decoration-transparent underline-offset-4 group-hover:decoration-current first-letter:uppercase print:inline-block print:text-[8pt]">
                  {event.type === "fullMoon"
                    ? t("calendar:highlights.fullMoonName", { year })
                    : getEventName(event, t)}
                </span>{" "}
                <span className="leading-relaxed text-pretty tabular-nums print:leading-tight">
                  {getHighlightText(event, { t, locale, city })}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </ContentSection>
  );
}
