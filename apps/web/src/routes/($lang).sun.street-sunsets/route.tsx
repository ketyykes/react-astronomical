import { useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/street-sunsets";
import "@/locales/texts/sun";

import type { Route } from "./+types/route";
import { NextSunset } from "./components/next-sunset";
import { StreetFigure } from "./components/street-figure";
import { StreetSunsetSources } from "./components/street-sunset-sources";
import { StreetSunsetsFaq } from "./components/street-sunsets-faq";
import { YearList } from "./components/year-list";
import { getPageData } from "./page-data.server";

export function loader({ url }: Route.LoaderArgs) {
  return getPageData(new Date(), url.searchParams.get("year"));
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, sun, "street-sunsets": texts } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/sun/street-sunsets";

  return buildMeta({
    origin,
    path,
    locale,
    title: texts.meta.title,
    description: texts.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: sun.name, path: "/sun" },
      { name: texts.name, path },
    ]),
  });
}

export default function StreetSunsets({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["street-sunsets", "sun"]);
  const { now, upcoming, year, events } = loaderData;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[7fr_5fr] lg:items-center lg:pt-8">
        <div className="space-y-6">
          <div className="space-y-3">
            <Breadcrumbs parent={{ path: "/sun", name: t("sun:name") }} current={t("name")} />
            <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              {t("title")}
            </h1>
          </div>
          <NextSunset upcoming={upcoming} now={now} />
        </div>
        <StreetFigure />
      </div>
      <YearList year={year} events={events} />
      <StreetSunsetsFaq />
      <StreetSunsetSources />
    </div>
  );
}
