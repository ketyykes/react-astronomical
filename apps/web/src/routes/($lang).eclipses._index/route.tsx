import { useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, localizePath, parseLocalePrefix } from "@/i18n/config";
import { resolveCity } from "@/lib/cities";
import { buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";
import { getNextEclipses, getUpcomingYears } from "./city-eclipses.server";
import { EclipseFaq } from "./components/eclipse-faq";
import { EclipseList } from "./components/eclipse-list";
import { NextEclipses } from "./components/next-eclipses";

export function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const visibleOnly = url.searchParams.get("visible") === "1";
  const now = new Date();

  return {
    city,
    visibleOnly,
    next: getNextEclipses(now, city),
    years: getUpcomingYears(now, city, visibleOnly),
  };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, eclipses } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/eclipses";
  const breadcrumbs = [
    { name: common.site.name, path: "/" },
    { name: eclipses.title, path },
  ];

  return buildMeta({
    origin,
    path,
    locale,
    title: eclipses.meta.title,
    description: eclipses.meta.description,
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

export default function Eclipses({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("eclipses");
  const { city, visibleOnly, next, years } = loaderData;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-6 lg:pt-8">
        <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
          {t("title")}
        </h1>
        <CityPicker cityId={city.id} />
        <div className="pt-4">
          <NextEclipses {...next} city={city} />
        </div>
      </div>
      <EclipseList years={years} city={city} visibleOnly={visibleOnly} />
      <EclipseFaq />
    </div>
  );
}
