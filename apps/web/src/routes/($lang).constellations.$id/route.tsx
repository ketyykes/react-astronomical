import { useTranslation } from "react-i18next";
import { data, isRouteErrorResponse, Link } from "react-router";

import { AdjacentLinks } from "@/components/adjacent-links";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CityPicker } from "@/components/city-picker";
import { ConstellationSources } from "@/components/constellation-sources";
import { useCityPath } from "@/hooks/use-city-path";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { getConstellation } from "@/lib/astronomy/constellations.server";
import { resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";
import { ConstellationAnswer } from "./components/constellation-answer";
import { ConstellationChart } from "./components/constellation-chart";
import { ConstellationFactList } from "./components/constellation-fact-list";
import { FindingGuide } from "./components/finding-guide";
import { RelatedLinks } from "./components/related-links";
import { StarTable } from "./components/star-table";
import { getCityView, getConstellationDetails } from "./constellation-details.server";
import { type ConstellationText, getAnswerSentences } from "./constellation-text";

export function loader({ url, params, context }: Route.LoaderArgs) {
  const constellation = getConstellation(params.id);
  if (!constellation) throw data(null, { status: 404 });

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const now = new Date();
  const city = resolveCity(url.searchParams.get("city"));
  const details = getConstellationDetails(constellation, now, city, locale);

  // 標題與描述不含所選城市，以標準頁（不帶參數）的預設城市為準
  const defaultCity = resolveCity(null);
  const defaultView = getCityView(constellation, now, defaultCity, locale);
  const t: ConstellationText = getI18nInstance(context).getFixedT(locale, [
    "constellations",
    "common",
    "cities",
  ]);
  const name = t(`names.${constellation.id}`);
  const isHidden = defaultView.visibility.status !== "visible";
  const [when, where] = getAnswerSentences(t, defaultView, t(`cities:${defaultCity.id}`), locale);
  // 看得到時第一句就是答案；看不到時還要說明去哪裡才看得到
  const answer = isHidden ? [when, where].join(locale === "en" ? " " : "") : when;

  return {
    details,
    city,
    page: {
      title: t(isHidden ? "detail.meta.hiddenTitle" : "detail.meta.title", { name }),
      description: t("detail.meta.description", { answer, name, star: details.stars[0].name }),
    },
  };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  // 找不到時由錯誤頁接手，沒有資料
  if (!loaderData) return [];

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, constellations } = resources[locale];
  const origin = getOrigin(matches);
  const { id } = loaderData.details;
  const path = `/constellations/${id}`;

  return buildMeta({
    origin,
    path,
    locale,
    ...loaderData.page,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: constellations.name, path: "/constellations" },
      { name: constellations.names[id], path },
    ]),
  });
}

export default function ConstellationDetail({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("constellations");
  const { details, city } = loaderData;
  const name = t(`names.${details.id}`);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <div className="space-y-3">
            <Breadcrumbs parent={{ path: "/constellations", name: t("name") }} current={name} />
            <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              {name}
            </h1>
          </div>
          <CityPicker cityId={city.id} />
          <ConstellationAnswer details={details} city={city} />
        </div>
        <ConstellationChart details={details} />
      </div>
      <FindingGuide details={details} />
      <StarTable details={details} />
      <ConstellationFactList details={details} />
      <RelatedLinks id={details.id} city={city} />
      <AdjacentLinks
        label={t("detail.adjacent.label")}
        previous={{
          path: `/constellations/${details.previous}`,
          label: t("detail.adjacent.previous"),
          name: t(`names.${details.previous}`),
        }}
        next={{
          path: `/constellations/${details.next}`,
          label: t("detail.adjacent.next"),
          name: t(`names.${details.next}`),
        }}
      />
      <ConstellationSources />
    </div>
  );
}

/** 找不到星座時提供回到列表的連結，其他錯誤交給全站的錯誤頁 */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const { t } = useTranslation("constellations");
  const getCityPath = useCityPath();
  if (!isRouteErrorResponse(error) || error.status !== 404) {
    throw error;
  }

  return (
    <div className="py-8 sm:py-16">
      <h1 className="text-4xl font-bold sm:text-5xl">404</h1>
      <p className="mt-4">{t("detail.notFound")}</p>
      <Link
        to={getCityPath("/constellations")}
        className="mt-8 inline-block text-primary underline underline-offset-4"
      >
        {t("detail.backToList")}
      </Link>
    </div>
  );
}
