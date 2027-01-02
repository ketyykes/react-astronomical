import { useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getNextCentralEclipses } from "@/lib/astronomy/central-eclipses.server";
import { resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/eclipses";

import type { Route } from "./+types/route";
import { getNextEclipses, getNextTotalEclipse, getUpcomingYears } from "./city-eclipses.server";
import { CentralEclipses } from "./components/central-eclipses";
import { EclipseFaq } from "./components/eclipse-faq";
import { EclipseList } from "./components/eclipse-list";
import { NextEclipses } from "./components/next-eclipses";
import { ShadowTour } from "./components/shadow-tour";
import { getTotalEclipses } from "./total-eclipses.server";

export function loader({ url, params }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const visibleOnly = url.searchParams.get("visible") !== "all";
  const now = new Date();
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;

  return {
    city,
    visibleOnly,
    next: getNextEclipses(now, city),
    nextTotal: getNextTotalEclipse(now, locale),
    totals: getTotalEclipses(now, locale),
    central: getNextCentralEclipses(now, city),
    ...getUpcomingYears(now, city, visibleOnly),
  };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, eclipses } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/eclipses";

  return buildMeta({
    origin,
    path,
    locale,
    title: eclipses.meta.title,
    description: eclipses.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: eclipses.title, path },
    ]),
  });
}

export default function Eclipses({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("eclipses");
  const { city, visibleOnly, next, nextTotal, totals, central, years, hiddenCount } = loaderData;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-6 lg:pt-8">
        <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
          {t("title")}
        </h1>
        <CityPicker cityId={city.id} />
        <div className="pt-4">
          <NextEclipses {...next} total={nextTotal} city={city} />
        </div>
      </div>
      {totals.length > 0 && <ShadowTour eclipses={totals} city={city} />}
      <EclipseList years={years} hiddenCount={hiddenCount} city={city} visibleOnly={visibleOnly} />
      <CentralEclipses {...central} city={city} />
      <EclipseFaq />
    </div>
  );
}
