import { useTranslation } from "react-i18next";
import { useSearchParams, type ShouldRevalidateFunctionArgs } from "react-router";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { FutureMissions } from "@/components/future-missions";
import { LandingExplorer } from "@/components/globe/landing-explorer";
import { LandingList } from "@/components/globe/landing-list";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getLandingPage } from "@/lib/landings/landing-page.server";
import { getFutureMissions } from "@/lib/missions/future-missions";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/future-missions";
import "@/locales/texts/landings";
import "@/locales/texts/moon";
import "@/locales/texts/moon-landings";

import type { Route } from "./+types/route";
import { MoonLandingsAnswer } from "./components/moon-landings-answer";
import { MoonLandingsFaq } from "./components/moon-landings-faq";
import { MoonLandingsSources } from "./components/moon-landings-sources";

const DEFAULT_SITE = "apollo-11";

export function loader({ params }: Route.LoaderArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const now = new Date();
  return {
    ...getLandingPage("moon", locale, now),
    future: getFutureMissions("moon", now),
  };
}

// 選取任務只改變查詢參數，資料都已經在手上，不必等伺服器
export function shouldRevalidate({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname !== nextUrl.pathname;
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, moon, "moon-landings": landings } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/moon-landings";

  return buildMeta({
    origin,
    path,
    locale,
    title: landings.meta.title,
    description: landings.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: moon.name, path: "/moon" },
      { name: landings.name, path },
    ]),
  });
}

export default function MoonLandings({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["moon-landings", "moon"]);
  const [searchParams] = useSearchParams();
  const { missions, sun, dataDate } = loaderData;
  const requested = searchParams.get("site");
  const selected =
    missions.find(({ id }) => id === requested) ?? missions.find(({ id }) => id === DEFAULT_SITE)!;

  return (
    <div className="space-y-12 lg:space-y-16">
      <LandingExplorer body="moon" missions={missions} selected={selected} sun={sun}>
        <div className="space-y-3">
          <Breadcrumbs parent={{ path: "/moon", name: t("moon:name") }} current={t("name")} />
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
        </div>
        <MoonLandingsAnswer missions={missions} dataDate={dataDate} />
      </LandingExplorer>
      <LandingList title={t("list")} missions={missions} selectedId={selected.id} />
      <FutureMissions topic="moon" ids={loaderData.future} />
      <MoonLandingsFaq />
      <MoonLandingsSources dataDate={dataDate} />
    </div>
  );
}
