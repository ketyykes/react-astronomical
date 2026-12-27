import { useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, localizePath, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import {
  getMoonMonth,
  getMoonState,
  getUpcomingQuarters,
  resolveMonth,
} from "@/lib/astronomy/moon.server";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { resolveCity } from "@/lib/cities";
import { getFormatter } from "@/lib/format-time";
import { buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";
import { MonthCalendar } from "./components/month-calendar";
import { MoonAnswer } from "./components/moon-answer";
import { MoonFaq } from "./components/moon-faq";
import { MoonFigure } from "./components/moon-figure";
import { QuarterTable } from "./components/quarter-table";
import { getLocalDate } from "./local-date";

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
  const breadcrumbs = [
    { name: common.site.name, path: "/" },
    { name: moon.name, path },
  ];

  return buildMeta({
    origin,
    path,
    locale,
    title: loaderData?.title ?? moon.meta.title,
    description: moon.meta.description,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        item: `${origin}${localizePath(item.path, locale)}`,
      })),
    },
  });
}

export default function Moon({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["moon", "cities"]);
  const { city, now, today, moon, quarters, calendar, monthName } = loaderData;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title", { city: t(`cities:${city.id}`) })}
          </h1>
          <CityPicker cityId={city.id} />
          <MoonAnswer now={now} today={today} moon={moon} quarters={quarters} city={city} />
        </div>
        <MoonFigure moon={moon} city={city} />
      </div>
      <MonthCalendar calendar={calendar} monthName={monthName} today={today} city={city} />
      <QuarterTable quarters={quarters} city={city} />
      <MoonFaq />
    </div>
  );
}
