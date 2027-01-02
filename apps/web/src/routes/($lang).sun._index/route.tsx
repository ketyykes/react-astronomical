import { useMemo } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, type ShouldRevalidateFunctionArgs } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { DateField } from "@/components/date-field";
import { useCityPath } from "@/hooks/use-city-path";
import { useElapsedMs } from "@/hooks/use-elapsed-ms";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getSunDay, getSunYear } from "@/lib/astronomy/sun-times";
import { FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { formatDate, formatFullDate, getLocalDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/sky";
import "@/locales/texts/sun";

import type { Route } from "./+types/route";
import { DayLight } from "./components/day-light";
import { DaySky } from "./components/day-sky";
import { MonthTable } from "./components/month-table";
import { NoonSun } from "./components/noon-sun";
import { SunAnswer } from "./components/sun-answer";
import { SunFaq } from "./components/sun-faq";
import { SunPathFigure } from "./components/sun-path-figure";
import { SunSources } from "./components/sun-sources";
import { YearSection } from "./components/year-section";
import { useSelectedDate } from "./use-selected-date";

const MINUTE = 60_000;

export function loader({ url }: Route.LoaderArgs) {
  return { city: resolveCity(url.searchParams.get("city")), now: new Date() };
}

// 選日期只改變網址，時刻都在瀏覽器裡計算，不必重新請求
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  const isSamePage =
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.searchParams.get("city") === nextUrl.searchParams.get("city");
  return !isSamePage && defaultShouldRevalidate;
}

const LINK_CLASS =
  "inline-flex min-h-11 items-center underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, sun } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/sun";

  return buildMeta({
    origin,
    path,
    locale,
    title: sun.meta.title,
    description: sun.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: sun.name, path },
    ]),
  });
}

export default function Sun({ loaderData: { city, now } }: Route.ComponentProps) {
  const { t } = useTranslation(["sun", "cities"]);
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  // 每分鐘更新；開著頁面過了當地午夜，「今天」也跟著換
  const elapsedMs = useElapsedMs(now, MINUTE);
  const current = now.getTime() + elapsedMs;
  const today = getLocalDate(new Date(current), city.timeZone);
  const [date, setDate] = useSelectedDate(today);
  const selectedYear = Number(date.slice(0, 4));
  const day = useMemo(() => getSunDay(date, city), [date, city]);
  const year = useMemo(() => getSunYear(selectedYear, city), [selectedYear, city]);
  // 看的不是今天時為 null
  const currentTime = date === today ? current : null;

  const formatTitleDate = () => {
    const time = new Date(date);
    return date.slice(0, 4) === today.slice(0, 4)
      ? formatDate(time, locale, "UTC")
      : formatFullDate(time, locale, "UTC");
  };

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance min-[20rem]:break-keep sm:text-5xl sm:leading-tight">
            <Trans
              t={t}
              i18nKey={currentTime === null ? "title.other" : "title.today"}
              values={{ city: t(`cities:${city.id}`), date: formatTitleDate() }}
              components={{ wbr: <wbr /> }}
            />
          </h1>
          <CityPicker cityId={city.id} />
          <DateField
            date={date}
            first={FIRST_DATE}
            last={LAST_DATE}
            current={today}
            labels={{
              group: t("controls.label"),
              date: t("controls.date"),
              previous: t("controls.previous"),
              next: t("controls.next"),
              current: t("controls.today"),
              submit: t("controls.submit"),
            }}
            onChange={setDate}
          />
          <SunAnswer day={day} city={city} now={currentTime} />
          {city.timeZone === TAIWAN_TIME_ZONE && (
            <div className="flex flex-wrap gap-x-6">
              <Link
                to={getCityPath(`/sun/taiwan${currentTime === null ? `?date=${date}` : ""}`)}
                className={LINK_CLASS}
              >
                {t("spots")}
              </Link>
              <Link to={getCityPath("/sun/street-sunsets")} className={LINK_CLASS}>
                {t("streets")}
              </Link>
            </div>
          )}
        </div>
        <SunPathFigure day={day} extremes={year.extremes} city={city} now={currentTime} />
      </div>
      <DaySky day={day} city={city} now={currentTime} />
      <DayLight day={day} city={city} />
      <NoonSun day={day} city={city} />
      <YearSection year={year} date={date} city={city} onChange={setDate} />
      <MonthTable date={date} city={city} />
      <SunFaq thisYear={Number(today.slice(0, 4))} />
      <SunSources />
    </div>
  );
}
