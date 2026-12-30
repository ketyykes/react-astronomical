import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useLocale } from "@/hooks/use-locale";
import { getSunDay } from "@/lib/astronomy/sun-times";
import { isSelectableDate } from "@/lib/calendar-date";
import type { City } from "@/lib/cities";
import { formatDate, formatMonth, formatTime, getFormatter } from "@/lib/format-time";

import { addMonths, getMonthDates } from "../month";
import { formatDuration } from "../sun-format";

const LINK_CLASS =
  "flex h-11 items-center gap-1 border border-input px-3 outline-ring not-first:-ml-px hover:bg-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2";

/** 選擇的日期所在月份，每一天的日出、日落與白天長度 */
export function MonthTable({ date, city }: { date: string; city: City }) {
  const { t } = useTranslation(["sun", "cities", "common"]);
  const { locale } = useLocale();
  const weekday = getFormatter(locale, { timeZone: "UTC", weekday: "short" });
  const format = (time: number) => formatTime(new Date(time), locale, city.timeZone);
  const title = t("month.title", { month: formatMonth(new Date(date), locale, "UTC") });

  return (
    <ContentSection title={title} note={t("month.note", { city: t(`cities:${city.id}`) })}>
      <MonthNavigation date={date} />
      <table
        aria-label={title}
        className="mt-6 w-full text-left tabular-nums max-[22.4rem]:text-sm"
      >
        <thead className="text-sm text-muted-foreground">
          <tr className="border-b border-foreground">
            {(["date", "sunrise", "sunset", "daylight"] as const).map((column) => (
              <th
                key={column}
                scope="col"
                className="pb-2 font-normal not-first:pl-2 last:text-right sm:not-first:pl-3"
              >
                {t(`month.${column}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {getMonthDates(date).map((current) => {
            const { morning, evening, daylight } = getSunDay(current, city);
            const time = new Date(current);
            return (
              <tr
                key={current}
                aria-current={current === date ? "date" : undefined}
                className="border-b aria-[current=date]:bg-secondary aria-[current=date]:font-bold"
              >
                <th scope="row" className="py-2 text-left [font-weight:inherit] whitespace-nowrap">
                  <time dateTime={current}>{formatDate(time, locale, "UTC", "short")}</time>{" "}
                  <span className="text-sm text-muted-foreground max-[23.4rem]:sr-only">
                    {weekday.format(time)}
                  </span>
                </th>
                <td className="py-2 pl-2 sm:pl-3">{format(morning.horizon)}</td>
                <td className="py-2 pl-2 sm:pl-3">{format(evening.horizon)}</td>
                <td className="py-2 pl-2 text-right whitespace-nowrap sm:pl-3">
                  {formatDuration(daylight, t)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </ContentSection>
  );
}

/** 以連結切換月份，網址可分享，沒有 JavaScript 也能用 */
function MonthNavigation({ date }: { date: string }) {
  const { t } = useTranslation("sun");
  const [searchParams] = useSearchParams();
  const previous = addMonths(date, -1);
  const next = addMonths(date, 1);

  function getLink(target: string) {
    const params = new URLSearchParams(searchParams);
    params.set("date", target);
    return { search: params.toString() };
  }

  return (
    <nav aria-label={t("month.navigation")} className="flex max-[22.4rem]:flex-wrap print:hidden">
      {isSelectableDate(previous) && (
        <Link to={getLink(previous)} preventScrollReset className={LINK_CLASS}>
          <ChevronLeft aria-hidden className="size-4" />
          {t("month.previous")}
        </Link>
      )}
      {isSelectableDate(next) && (
        <Link to={getLink(next)} preventScrollReset className={LINK_CLASS}>
          {t("month.next")}
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      )}
    </nav>
  );
}
