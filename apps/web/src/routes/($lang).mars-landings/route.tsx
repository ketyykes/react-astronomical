import { useTranslation } from "react-i18next";
import { useSearchParams, type ShouldRevalidateFunctionArgs } from "react-router";

import { LandingExplorer } from "@/components/globe/landing-explorer";
import { LandingList } from "@/components/globe/landing-list";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getLandingPage } from "@/lib/landings/landing-page.server";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/landings";
import "@/locales/texts/mars-landings";

import type { Route } from "./+types/route";
import { MarsLandingsAnswer } from "./components/mars-landings-answer";
import { MarsLandingsFaq } from "./components/mars-landings-faq";
import { MarsLandingsSources } from "./components/mars-landings-sources";
import { WatchSunset } from "./components/watch-sunset";
import { getSol } from "./watch-sunset/sol.server";

const DEFAULT_SITE = "perseverance";

export function loader({ params }: Route.LoaderArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const now = new Date();
  return { ...getLandingPage("mars", locale, now), sol: getSol(now) };
}

// 選取任務只改變查詢參數，資料都已經在手上，不必等伺服器
export function shouldRevalidate({ currentUrl, nextUrl }: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname !== nextUrl.pathname;
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, "mars-landings": landings } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/mars-landings";

  return buildMeta({
    origin,
    path,
    locale,
    title: landings.meta.title,
    description: landings.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: landings.name, path },
    ]),
  });
}

export default function MarsLandings({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("mars-landings");
  const [searchParams] = useSearchParams();
  const { missions, sun, sol, dataDate } = loaderData;
  const requested = searchParams.get("site");
  const selected =
    missions.find(({ id }) => id === requested) ?? missions.find(({ id }) => id === DEFAULT_SITE)!;

  return (
    <div className="space-y-12 lg:space-y-16">
      <LandingExplorer
        body="mars"
        missions={missions}
        selected={selected}
        sun={sun}
        dataDate={dataDate}
      >
        <div className="space-y-3">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
        </div>
        <MarsLandingsAnswer missions={missions} dataDate={dataDate} />
      </LandingExplorer>
      <WatchSunset site={selected} missions={missions} sol={sol} />
      <LandingList
        title={t("list")}
        missions={missions}
        selectedId={selected.id}
        dataDate={dataDate}
      />
      <MarsLandingsFaq />
      <MarsLandingsSources dataDate={dataDate} />
    </div>
  );
}
