import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { type ShouldRevalidateFunctionArgs, useLocation, useNavigationType } from "react-router";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { EXOPLANET_HIGHLIGHTS } from "@/lib/exoplanets/highlights.server";
import { formatNumber } from "@/lib/format-number";
import { formatFullDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/exoplanets";
import "@/locales/texts/planets";
import "@/locales/texts/solar-system";

import type { Route } from "./+types/route";
import { ExoplanetFaq } from "./components/exoplanet-faq";
import { ExoplanetSources } from "./components/exoplanet-sources";
import { NotableList } from "./components/notable-list";
import { PlanetChart, PlanetChartNotes } from "./components/planet-chart";
import { PlanetDetails } from "./components/planet-details";
import { PlanetSearch } from "./components/planet-search";
import { PlanetTable } from "./components/planet-table";
import { StandingThere } from "./components/standing-there";
import { formatValue, getDisplayName } from "./exoplanet-text";
import { useAllExoplanets } from "./use-all-exoplanets";
import { useSelectedPlanet } from "./use-selected-planet";

export function loader() {
  return EXOPLANET_HIGHLIGHTS;
}

// 選取行星只改變查詢參數，資料都在瀏覽器裡
export function shouldRevalidate({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname !== nextUrl.pathname;
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, planets, exoplanets } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/exoplanets";

  return buildMeta({
    origin,
    path,
    locale,
    title: exoplanets.meta.title,
    description: exoplanets.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: planets.name, path: "/planets" },
      { name: exoplanets.name, path },
    ]),
  });
}

export default function Exoplanets({ loaderData }: Route.ComponentProps) {
  const { date, total, charted, estimated, nearest, similar, planets: highlights } = loaderData;
  const { t } = useTranslation(["exoplanets", "planets"]);
  const { locale } = useLocale();
  const { key, state } = useLocation();
  const navigationType = useNavigationType();
  const chartRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLElement>(null);
  // 圖快要進入畫面、開始搜尋，或網址指定的行星不在清單裡時，才載入全部行星
  const [isRequested, setIsRequested] = useState(false);
  const { planets, status } = useAllExoplanets(isRequested);
  const { selected, isMissing, select } = useSelectedPlanet(planets ?? highlights);

  useEffect(() => {
    if (isMissing) {
      setIsRequested(true);
    }
  }, [isMissing]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRequested(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(chartRef.current!);
    return () => observer.disconnect();
  }, []);

  // 清單離圖很遠，從清單選取後捲到看得見圖為止，並移動焦點；上一頁、下一頁則維持原本的位置
  useEffect(() => {
    if (navigationType !== "POP" && state?.isFromList) {
      chartRef.current?.scrollIntoView({ block: "nearest" });
      detailsRef.current?.focus({ preventScroll: true });
    }
  }, [key, state, navigationType]);

  const getPlanets = (ids: string[]) =>
    ids.map((id) => highlights.find((planet) => planet.id === id)!);
  const [closest] = getPlanets(nearest);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr]">
        <div className="space-y-6 lg:pt-8">
          <div className="space-y-3">
            <Breadcrumbs
              parent={{ path: "/planets", name: t("planets:name") }}
              current={t("name")}
            />
            <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              {t("title")}
            </h1>
          </div>
          <div className="max-w-prose space-y-3">
            <p className="text-lg leading-relaxed text-pretty tabular-nums">
              {t("answer", {
                date: formatFullDate(new Date(date), locale, "UTC"),
                total: formatNumber(total, locale),
                nearest: getDisplayName(closest.name, locale),
                distance: formatValue(closest.distance!, locale),
              })}
            </p>
            <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
              {t("scope")}
            </p>
          </div>
          <PlanetSearch
            planets={planets ?? highlights}
            status={status}
            onFocus={() => setIsRequested(true)}
            onSelect={select}
          />
        </div>
        <div className="space-y-4 lg:row-span-2">
          <PlanetChart
            ref={chartRef}
            planets={planets}
            highlights={highlights}
            selected={selected}
            onSelect={select}
          />
          <PlanetChartNotes
            charted={charted}
            estimated={estimated}
            total={total}
            status={status}
            missingPlanet={isMissing ? getDisplayName(selected.name, locale) : null}
          />
        </div>
        <PlanetDetails ref={detailsRef} planet={selected} />
      </div>
      <StandingThere planet={selected} />
      <PlanetTable
        title={t("nearest.title")}
        note={t("nearest.note")}
        planets={getPlanets(nearest)}
        selectedId={selected.id}
      />
      <PlanetTable
        title={t("similar.title")}
        note={t("similar.note")}
        planets={getPlanets(similar)}
        selectedId={selected.id}
      />
      <NotableList planets={highlights} selectedId={selected.id} />
      <ExoplanetFaq />
      <ExoplanetSources date={date} />
    </div>
  );
}
