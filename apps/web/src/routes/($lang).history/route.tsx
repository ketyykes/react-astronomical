import { useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { DateField } from "@/components/date-field";
import { useDateParam } from "@/hooks/use-date-param";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { formatDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/history";

import type { Route } from "./+types/route";
import { HistoryAnswer } from "./components/history-answer";
import { HistoryYear } from "./components/history-year";
import { getHistoryPage } from "./history-page.server";

export function loader({ url, params }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  return { city, ...getHistoryPage(new Date(), city, locale, url.searchParams.get("date")) };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, history } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/history";

  return buildMeta({
    origin,
    path,
    locale,
    // 選了其他日期時，分頁標題也寫出日期
    title:
      loaderData && loaderData.date !== loaderData.today
        ? history.dayTitle.replace("{{date}}", formatDate(new Date(loaderData.date), locale, "UTC"))
        : history.meta.title,
    description: history.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: history.name, path },
    ]),
  });
}

export default function History({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("history");
  const { locale } = useLocale();
  const { city, today, date, events, previous, next, list } = loaderData;
  const [selected, setDate] = useDateParam(date, today);
  const isToday = date === today;
  const hasEvents = events.length > 0;

  // 沒有大事的日子標示離那天最近的一則，和開頭相同
  const nearest = previous.days < next.days ? previous : next;

  function getMarkedLabel(): string {
    if (!hasEvents) return t("list.nearest");
    return t(isToday ? "list.today" : "list.selected");
  }

  return (
    <div className="space-y-12 lg:space-y-16 print:space-y-6">
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8 print:pt-0">
        <div className="space-y-6">
          <div className="space-y-3">
            <h1 className="text-4xl leading-tight font-bold text-balance min-[20rem]:break-keep sm:text-5xl sm:leading-tight">
              {isToday
                ? t("title")
                : t("dayTitle", { date: formatDate(new Date(date), locale, "UTC") })}
            </h1>
          </div>
          <div className="space-y-4 print:hidden">
            <DateField
              date={selected}
              first={FIRST_DATE}
              last={LAST_DATE}
              current={today}
              labels={{
                group: t("controls.label"),
                date: t("controls.date"),
                previous: t("controls.previous"),
                next: t("controls.next"),
                current: t("controls.current"),
                submit: t("controls.submit"),
              }}
              onChange={setDate}
            />
            <CityPicker cityId={city.id} label={t("cityLabel")} />
          </div>
        </div>
        <HistoryAnswer
          date={date}
          isToday={isToday}
          events={events}
          previous={previous}
          next={next}
        />
      </div>
      <HistoryYear
        list={list}
        date={date}
        marked={{
          ids: (hasEvents ? events : nearest.events).map(({ id }) => id),
          label: getMarkedLabel(),
        }}
      />
    </div>
  );
}
