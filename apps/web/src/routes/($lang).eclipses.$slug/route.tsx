import { useTranslation } from "react-i18next";
import { data } from "react-router";

import { AdjacentLinks } from "@/components/adjacent-links";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CityPicker } from "@/components/city-picker";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { getEclipseSimulation } from "@/lib/astronomy/eclipse-simulation.server";
import { findEclipse } from "@/lib/astronomy/eclipses.server";
import { resolveCity } from "@/lib/cities";
import { getEclipseMapView } from "@/lib/eclipse-map/eclipse-map.server";
import { getTotalityCities } from "@/lib/eclipse-map/totality-cities.server";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/eclipses";

import type { Route } from "./+types/route";
import { CityTable } from "./components/city-table";
import { EclipseAnswer } from "./components/eclipse-answer";
import { EclipseFactList } from "./components/eclipse-fact-list";
import { EclipseHighlights } from "./components/eclipse-highlights";
import { EclipseMap } from "./components/eclipse-map";
import { EclipseSafety } from "./components/eclipse-safety";
import { EclipseSimulator } from "./components/eclipse-simulator";
import { PhaseTable } from "./components/phase-table";
import { TotalityTable } from "./components/totality-table";
import { getEclipseDetails } from "./eclipse-details.server";
import { getEclipseName, getKindName, getPageMeta } from "./eclipse-text";

// 直播的消息大約一年前才有
const STREAM_WINDOW_MS = 400 * 86_400_000;

export function loader({ url, params, context }: Route.LoaderArgs) {
  const eclipse = findEclipse(params.slug);
  if (!eclipse) throw data(null, { status: 404 });

  const city = resolveCity(url.searchParams.get("city"));
  const details = getEclipseDetails(eclipse, city);
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const t = getI18nInstance(context).getFixedT(locale, "eclipses");

  const wait = Date.parse(eclipse.peak) - Date.now();

  return {
    ...details,
    city,
    // 直播頁大約只列出一年內的
    isStreamedSoon: !details.isPast && wait < STREAM_WINDOW_MS,
    map: getEclipseMapView(eclipse.slug, locale),
    simulation: getEclipseSimulation(eclipse, city),
    totalityCities: getTotalityCities(eclipse.slug),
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

  return buildMeta({
    origin,
    path,
    locale,
    title,
    description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: eclipses.title, path: "/eclipses" },
      { name, path },
    ]),
  });
}

export default function EclipseDetail({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("eclipses");
  const { locale } = useLocale();
  const {
    eclipse,
    city,
    view,
    phases,
    cities,
    elsewhere,
    facts,
    isPast,
    nextVisible,
    previous,
    next,
    map,
    simulation,
    totalityCities,
    isStreamedSoon,
    page,
  } = loaderData;
  const kindName = getKindName(t, eclipse);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-6 lg:pt-8">
        <div className="space-y-3">
          <Breadcrumbs parent={{ path: "/eclipses", name: t("title") }} current={page.name} />
          <h1 className="text-4xl leading-tight font-bold text-balance break-keep wrap-anywhere sm:text-5xl sm:leading-tight">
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
            isPast={isPast}
            view={view}
            elsewhere={elsewhere}
            facts={facts}
            city={city}
          >
            <EclipseHighlights
              eclipse={eclipse}
              city={city}
              longest={
                map?.path?.longest && map.longestPlace
                  ? { name: map.longestPlace, durationSeconds: map.path.longest.durationSeconds }
                  : null
              }
              nextVisible={nextVisible}
            />
          </EclipseAnswer>
        </div>
      </div>
      {simulation && (
        // 換一次食或換城市時回到食甚
        <EclipseSimulator key={`${eclipse.slug}-${city.id}`} simulation={simulation} city={city} />
      )}
      {map && eclipse.type === "solar" && (
        // 換一次日食或換城市時，標記回到所選城市
        <EclipseMap
          key={`map-${eclipse.slug}-${city.id}`}
          map={map}
          kind={eclipse.kind}
          city={city}
          cityView={view}
        />
      )}
      {totalityCities.length > 0 && <TotalityTable cities={totalityCities} />}
      <EclipseSafety eclipse={eclipse} view={view} city={city} />
      <PhaseTable
        localType={view?.type ?? eclipse}
        phases={phases}
        isVisible={view !== null}
        isPast={isPast}
        isStreamedSoon={isStreamedSoon}
        city={city}
      />
      <CityTable type={eclipse.type} cities={cities} currentId={city.id} />
      {facts && <EclipseFactList eclipse={eclipse} facts={facts} />}
      <AdjacentLinks
        label={t("detail.adjacent.label")}
        previous={
          previous && {
            path: `/eclipses/${previous.slug}`,
            label: t("detail.adjacent.previous"),
            name: getEclipseName(t, locale, previous),
          }
        }
        next={
          next && {
            path: `/eclipses/${next.slug}`,
            label: t("detail.adjacent.next"),
            name: getEclipseName(t, locale, next),
          }
        }
      />
    </div>
  );
}
