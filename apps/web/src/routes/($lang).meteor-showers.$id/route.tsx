import { useTranslation } from "react-i18next";
import { data } from "react-router";

import { AdjacentLinks } from "@/components/adjacent-links";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { findShower } from "@/lib/astronomy/meteor-showers.server";
import { CITIES, resolveCity } from "@/lib/cities";
import { formatDate, getLocalDate } from "@/lib/format-time";
import { roundToHour } from "@/lib/meteor-format";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/meteors";
import "@/locales/texts/sky";

import type { Route } from "./+types/route";
import { MeteorSky } from "./components/meteor-sky";
import { NearbyNights } from "./components/nearby-nights";
import { PeakForecasts } from "./components/peak-forecasts";
import { RadiantChart } from "./components/radiant-chart";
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
  // 與頁面相同，極大時刻取到整點，日期才會一致
  const peak = roundToHour(details.peak);
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const t = getI18nInstance(context).getFixedT(locale, "meteors");
  const name = t(`names.${shower.id}`);
  // 標題與描述不含所選城市，日期以標準頁（不帶參數）的預設城市為準
  const { timeZone } = resolveCity(null);

  return {
    details,
    city,
    page: {
      title: t("detail.meta.title", { name, year: getLocalDate(peak, timeZone).slice(0, 4) }),
      description: t("detail.meta.description", {
        name,
        date: formatDate(peak, locale, timeZone),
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
  const { details, city } = loaderData;
  const name = t(`names.${details.shower.id}`);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-6 lg:pt-8">
        <div className="space-y-3">
          <Breadcrumbs parent={{ path: "/meteor-showers", name: t("title") }} current={name} />
          <h1 className="text-4xl break-keep wrap-break-word leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {name}
          </h1>
        </div>
        <CityPicker cityId={city.id} />
        <div className="pt-4">
          <ShowerAnswer details={details} city={city} />
        </div>
      </div>
      {details.best && details.hour && (
        // 沒有圖就沒有意義，列印與 Markdown 版都略過；顆數與方向前面已經寫了
        <div data-md-skip className="print:hidden">
          <MeteorSky best={details.best} hour={details.hour} shower={details.shower} city={city} />
        </div>
      )}
      <RateChart details={details} city={city} />
      {details.best && details.sky && (
        <RadiantChart best={details.best} sky={details.sky} shower={details.shower} city={city} />
      )}
      {details.nights.length > 0 && <NearbyNights nights={details.nights} city={city} />}
      <WatchingTips />
      <ShowerFactList shower={details.shower} />
      <PeakForecasts forecasts={details.forecasts} city={city} />
      <AdjacentLinks
        label={t("detail.adjacent.label")}
        previous={{
          path: `/meteor-showers/${details.previous}`,
          label: t("detail.adjacent.previous"),
          name: t(`names.${details.previous}`),
        }}
        next={{
          path: `/meteor-showers/${details.next}`,
          label: t("detail.adjacent.next"),
          name: t(`names.${details.next}`),
        }}
      />
    </div>
  );
}
