import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { useCityPath } from "@/hooks/use-city-path";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import {
  getMoonMonth,
  getMoonState,
  getUpcomingQuarters,
  resolveMonth,
} from "@/lib/astronomy/moon.server";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { resolveCity } from "@/lib/cities";
import { getFormatter, getLocalDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/moon";
import "@/locales/texts/moon-landings";
import "@/locales/texts/sky";

import type { Route } from "./+types/route";
import { MonthCalendar } from "./components/month-calendar";
import { MoonAnswer } from "./components/moon-answer";
import { MoonFaq } from "./components/moon-faq";
import { MoonFigure } from "./components/moon-figure";
import { QuarterTable } from "./components/quarter-table";

const UPCOMING_QUARTERS = 8;

export function loader({ url, params, context }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const now = new Date();
  const month = resolveMonth(url.searchParams.get("month"), now, city);
  const { moonrise, moonset } = getTonight(now, city).moon;

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const t = getI18nInstance(context).getFixedT(locale, "moon");
  const monthName = getFormatter(locale, {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
  }).format(new Date(month));

  return {
    city,
    now,
    today: getLocalDate(now, city.timeZone),
    moon: { ...getMoonState(now), moonrise, moonset },
    quarters: getUpcomingQuarters(now, UPCOMING_QUARTERS),
    calendar: getMoonMonth(month, city),
    monthName,
    title: t("meta.monthTitle", { month: monthName }),
  };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, moon } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/moon";

  return buildMeta({
    origin,
    path,
    locale,
    title: loaderData?.title ?? moon.meta.title,
    description: moon.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: moon.name, path },
    ]),
  });
}

export default function Moon({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["moon", "cities", "moon-landings"]);
  const { city, now, today, moon, quarters, calendar, monthName } = loaderData;
  const getCityPath = useCityPath();

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title", { city: t(`cities:${city.id}`) })}
          </h1>
          <CityPicker cityId={city.id} />
          <MoonAnswer now={now} today={today} moon={moon} quarters={quarters} city={city} />
          <Link
            to={getCityPath("/moon-landings")}
            className="inline-flex min-h-11 items-center underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
          >
            {t("moon-landings:link")}
          </Link>
        </div>
        <MoonFigure moon={moon} city={city} />
      </div>
      <MonthCalendar calendar={calendar} monthName={monthName} today={today} city={city} />
      <QuarterTable quarters={quarters} city={city} />
      <MoonFaq />
    </div>
  );
}
