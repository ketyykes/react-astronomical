import { cn } from "@react-astronomical/ui/lib/utils";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { YearEvent } from "@/lib/astronomy/year-events.server";
import type { City } from "@/lib/cities";
import { getFormatter } from "@/lib/format-time";

import { getEventDetails, getEventName, TEXT_NAMESPACES } from "../event-text";

/** 十二個月的所有天象；手機一欄、桌面兩欄 */
export function MonthList({
  months,
  city,
}: {
  months: { month: string; events: YearEvent[] }[];
  city: City;
}) {
  const { t } = useTranslation(["calendar", "cities"]);
  const { locale } = useLocale();
  const titleId = useId();
  const monthFormatter = getFormatter(locale, { timeZone: "UTC", month: "long" });

  return (
    <section aria-labelledby={titleId} className="border-t pt-8 print:pt-2">
      <h2 id={titleId} className="text-2xl font-bold">
        {t("months.title")}
      </h2>
      <div className="mt-3 max-w-prose space-y-1 text-sm leading-relaxed text-pretty text-muted-foreground print:mt-1 print:leading-tight print:max-w-none print:space-y-0 print:text-[8pt]">
        <p>{t("months.note", { city: t(`cities:${city.id}`) })}</p>
        <p>{t("months.terms")}</p>
        <p>{t("months.safety")}</p>
      </div>
      <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-2 print:mt-0 print:block print:columns-2 print:gap-x-4">
        {months.map(({ month, events }) => (
          <div key={month} className="print:pt-2">
            <h3 className="text-xl print:break-after-avoid print:text-base print:font-bold">
              {monthFormatter.format(new Date(month))}
            </h3>
            <ol className="mt-2 border-t border-foreground print:mt-0.5">
              {events.map((event) => (
                <li key={event.id} className="border-b print:break-inside-avoid">
                  <EventRow event={event} city={city} />
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}

function EventRow({ event, city }: { event: YearEvent; city: City }) {
  const { t } = useTranslation(TEXT_NAMESPACES);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const weekdayFormatter = getFormatter(locale, { timeZone: "UTC", weekday: "short" });

  return (
    <Link
      to={getCityPath(event.path)}
      className={cn(
        "group grid grid-cols-[3.5rem_1fr] gap-x-3 py-3 outline-ring focus-visible:outline-2 print:grid-cols-[2.75rem_1fr] print:gap-x-1 print:py-0.5 print:leading-tight print:text-[8pt]",
        !isVisible(event) && "text-muted-foreground",
      )}
    >
      <time dateTime={event.date} className="whitespace-nowrap">
        <span className="block text-2xl leading-none tabular-nums print:inline print:text-[8pt] print:font-bold">
          {Number(event.date.slice(-2))}
        </span>{" "}
        <span className="mt-1 block text-sm text-muted-foreground print:inline print:text-[8pt]">
          {weekdayFormatter.format(new Date(event.date))}
        </span>
      </time>{" "}
      {/* 列印時名稱與說明接成一段，整年才放得進兩頁 */}
      <span className="grid content-start gap-y-1 print:block">
        <span
          className={cn(
            "underline decoration-transparent underline-offset-4 group-hover:decoration-current first-letter:uppercase print:inline-block",
            isVisible(event) && "font-bold",
          )}
        >
          {getEventName(event, t)}
        </span>{" "}
        <span className="text-sm leading-relaxed text-pretty tabular-nums print:leading-tight print:text-[8pt]">
          {getEventDetails(event, { t, locale, city })}
        </span>
      </span>
    </Link>
  );
}

/** 所選城市看得到的天象；看不到的以較淡的顏色呈現 */
function isVisible(event: YearEvent): boolean {
  switch (event.type) {
    case "eclipse":
      return event.local !== null && event.eclipse.kind !== "penumbral";
    case "meteorShower":
      return event.best !== null;
    case "opposition":
    case "conjunction":
    case "elongation":
      return event.view.isVisible;
    default:
      return true;
  }
}
