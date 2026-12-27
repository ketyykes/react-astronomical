import { useTranslation } from "react-i18next";
import { data, Link } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { useEclipsePath } from "@/hooks/use-eclipse-path";
import { DEFAULT_LOCALE, localizePath, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { getEclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";
import { findEclipse } from "@/lib/astronomy/eclipses.server";
import { resolveCity } from "@/lib/cities";
import { buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";
import { AdjacentEclipses } from "./components/adjacent-eclipses";
import { CityTable } from "./components/city-table";
import { EclipseAnswer } from "./components/eclipse-answer";
import { EclipseFactList } from "./components/eclipse-fact-list";
import { EclipseSafety } from "./components/eclipse-safety";
import { EclipseSimulator } from "./components/eclipse-simulator";
import { PhaseTable } from "./components/phase-table";
import { getEclipseDetails } from "./eclipse-details.server";
import { getKindName, getPageMeta } from "./eclipse-text";

export function loader({ url, params, context }: Route.LoaderArgs) {
  const eclipse = findEclipse(params.slug);
  if (!eclipse) throw data(null, { status: 404 });

  const city = resolveCity(url.searchParams.get("city"));
  const details = getEclipseDetails(eclipse, city);
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const t = getI18nInstance(context).getFixedT(locale, "eclipses");

  return {
    ...details,
    city,
    simulation: getEclipseSimulation(eclipse, city),
    page: getPageMeta(t, locale, details.eclipse, details.facts),
  };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  // 找不到時由錯誤頁接手，沒有資料
  if (!loaderData) return [];

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, eclipses } = resources[locale];
  const { name, title, description } = loaderData.page;
  const origin = getOrigin(matches);
  const path = `/eclipses/${params.slug}`;
  const breadcrumbs = [
    { name: common.site.name, path: "/" },
    { name: eclipses.title, path: "/eclipses" },
    { name, path },
  ];

  return buildMeta({
    origin,
    path,
    locale,
    title,
    description,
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

export default function EclipseDetail({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("eclipses");
  const getEclipsePath = useEclipsePath();
  const {
    eclipse,
    city,
    view,
    phases,
    cities,
    elsewhere,
    facts,
    previous,
    next,
    simulation,
    page,
  } = loaderData;
  const kindName = getKindName(t, eclipse);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-6 lg:pt-8">
        <div className="space-y-3">
          <nav aria-label={t("detail.breadcrumbs")}>
            <ol className="flex flex-wrap gap-x-2 text-sm text-muted-foreground">
              <li>
                <Link
                  to={getEclipsePath()}
                  className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                >
                  {t("title")}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page">{page.name}</li>
            </ol>
          </nav>
          <h1 className="text-4xl break-keep leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {/* 窄螢幕放不下時，在日期與類型之間換行 */}
            {page.name.slice(0, -kindName.length)}
            <wbr />
            {kindName}
          </h1>
        </div>
        <CityPicker cityId={city.id} />
        <div className="pt-4">
          <EclipseAnswer
            eclipse={eclipse}
            view={view}
            elsewhere={elsewhere}
            facts={facts}
            city={city}
          />
        </div>
      </div>
      <EclipseSafety eclipse={eclipse} view={view} city={city} />
      {simulation && (
        // 換一次食或換城市時回到食甚
        <EclipseSimulator key={`${eclipse.slug}-${city.id}`} simulation={simulation} city={city} />
      )}
      <PhaseTable
        localType={view?.type ?? eclipse}
        phases={phases}
        isVisible={view !== null}
        city={city}
      />
      <CityTable type={eclipse.type} cities={cities} currentId={city.id} />
      {facts && <EclipseFactList eclipse={eclipse} facts={facts} />}
      <AdjacentEclipses previous={previous} next={next} />
    </div>
  );
}
