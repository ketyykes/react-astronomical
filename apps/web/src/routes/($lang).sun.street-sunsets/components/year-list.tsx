import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { ContentSection } from "@/components/content-section";
import {
  FIRST_STREET_YEAR,
  LAST_STREET_YEAR,
  type StreetSunset,
  VIEW_MINUTES,
} from "@/lib/astronomy/street-sunsets";

import { SunsetDays } from "./sunset-days";

const LINK_CLASS =
  "flex h-11 items-center gap-1 border border-input px-3 tabular-nums outline-ring not-first:-ml-px hover:bg-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2";

/** 一整年的懸日，由早到晚；每條街道出現兩次 */
export function YearList({ year, events }: { year: number; events: StreetSunset[] }) {
  const { t } = useTranslation("street-sunsets");
  const [searchParams] = useSearchParams();

  const getSearch = (target: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("year", String(target));
    return { search: params.toString() };
  };

  return (
    <ContentSection
      title={t("year.title", { year })}
      note={t("year.note", { minutes: VIEW_MINUTES })}
    >
      <div className="space-y-6">
        <nav aria-label={t("year.navigation")} className="flex print:hidden">
          {year > FIRST_STREET_YEAR && (
            <Link to={getSearch(year - 1)} preventScrollReset className={LINK_CLASS}>
              <ChevronLeft aria-hidden className="size-4" />
              {t("year.previous", { year: year - 1 })}
            </Link>
          )}
          {year < LAST_STREET_YEAR && (
            <Link to={getSearch(year + 1)} preventScrollReset className={LINK_CLASS}>
              {t("year.next", { year: year + 1 })}
              <ChevronRight aria-hidden className="size-4" />
            </Link>
          )}
        </nav>
        <ol data-testid="street-sunsets" className="border-t border-foreground">
          {events.map(({ street, days }) => (
            <li
              key={`${street}-${days[0].date}`}
              className="grid gap-x-6 gap-y-2 border-b py-4 sm:grid-cols-2 sm:items-center"
            >
              <div>
                <p className="font-bold">{t(`streets.${street}.name`)}</p>
                <p className="text-sm text-muted-foreground">
                  {t("year.street", {
                    place: t(`streets.${street}.place`),
                    section: t(`streets.${street}.section`),
                  })}
                </p>
              </div>
              <SunsetDays days={days} />
            </li>
          ))}
        </ol>
      </div>
    </ContentSection>
  );
}
