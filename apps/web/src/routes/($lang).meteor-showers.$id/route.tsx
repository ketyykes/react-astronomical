import { useTranslation } from "react-i18next";
import { data, Link } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { useCityPath } from "@/hooks/use-city-path";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { findShower } from "@/lib/astronomy/meteor-showers.server";
import { CITIES, resolveCity } from "@/lib/cities";
import { formatDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";
import { AdjacentShowers } from "./components/adjacent-showers";
import { PeakForecasts } from "./components/peak-forecasts";
import { RateChart } from "./components/rate-chart";
import { ShowerAnswer } from "./components/shower-answer";
import { ShowerFactList } from "./components/shower-fact-list";
import { WatchingTips } from "./components/watching-tips";
import { getShowerDetails } from "./shower-details.server";

export function loader({ url, params, context }: Route.LoaderArgs) {
  const shower = findShower(params.id);
  if (!shower) throw data(null, { status: 404 });

  const city = resolveCity(url.searchParams.get("city"));
  const details = getShowerDetails(shower, new Date(), city);
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const t = getI18nInstance(context).getFixedT(locale, "meteors");
  const name = t(`names.${shower.id}`);

  return {
    details,
    city,
    // 標題與描述不含所選城市，因此日期以世界時表示
    page: {
      title: t("detail.meta.title", { name, year: details.peak.getUTCFullYear() }),
      description: t("detail.meta.description", {
        name,
        date: formatDate(details.peak, locale, "UTC"),
        count: CITIES.length,
      }),
    },
  };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  // 找不到時由錯誤頁接手，沒有資料
  if (!loaderData) return [];

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, meteors } = resources[locale];
  const origin = getOrigin(matches);
  const { id } = loaderData.details.shower;
  const path = `/meteor-showers/${id}`;

  return buildMeta({
    origin,
    path,
    locale,
    ...loaderData.page,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: meteors.title, path: "/meteor-showers" },
      { name: meteors.names[id], path },
    ]),
  });
}

export default function MeteorShowerDetail({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("meteors");
  const getCityPath = useCityPath();
  const { details, city } = loaderData;
  const name = t(`names.${details.shower.id}`);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-6 lg:pt-8">
        <div className="space-y-3">
          <nav aria-label={t("detail.breadcrumbs")}>
            <ol className="flex flex-wrap gap-x-2 text-sm text-muted-foreground">
              <li>
                <Link
                  to={getCityPath("/meteor-showers")}
                  className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                >
                  {t("title")}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page">{name}</li>
            </ol>
          </nav>
          <h1 className="text-4xl break-keep leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {name}
          </h1>
        </div>
        <CityPicker cityId={city.id} />
        <div className="pt-4">
          <ShowerAnswer details={details} city={city} />
        </div>
      </div>
      <RateChart details={details} city={city} />
      <WatchingTips />
      <ShowerFactList shower={details.shower} />
      <PeakForecasts forecasts={details.forecasts} city={city} />
      <AdjacentShowers previous={details.previous} next={details.next} />
    </div>
  );
}
