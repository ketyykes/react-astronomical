import { cn } from "@react-astronomical/ui/lib/utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getApproachData } from "@/lib/asteroids/approaches.server";
import { getLargeApproaches } from "@/lib/asteroids/large-approaches";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/asteroids";
import "@/locales/texts/planets";

import type { Route } from "./+types/route";
import { ApophisSection } from "./components/apophis-section";
import { ApproachList } from "./components/approach-list";
import { AsteroidAnswer } from "./components/asteroid-answer";
import { AsteroidFaq } from "./components/asteroid-faq";
import { AsteroidSources } from "./components/asteroid-sources";
import { DistanceChart } from "./components/distance-chart";
import { LargeApproaches } from "./components/large-approaches";

export async function loader() {
  return { data: await getApproachData(), large: getLargeApproaches(new Date()) };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, planets, asteroids } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/asteroids";

  return buildMeta({
    origin,
    path,
    locale,
    title: asteroids.meta.title,
    description: asteroids.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: planets.name, path: "/planets" },
      { name: asteroids.name, path },
    ]),
  });
}

export default function Asteroids({ loaderData: { data, large } }: Route.ComponentProps) {
  const { t } = useTranslation(["asteroids", "planets"]);
  // 指到或聚焦的小行星，圖與清單同時標示
  const [activeId, setActiveId] = useState<string | null>(null);
  const approaches = data?.approaches ?? [];
  const hasChart = approaches.length > 0;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div
        className={cn("grid grid-cols-1 gap-x-12 gap-y-8", hasChart && "lg:grid-cols-[5fr_7fr]")}
      >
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
            <div className="text-lg leading-relaxed text-pretty tabular-nums">
              <AsteroidAnswer approaches={data && approaches} />
            </div>
            {hasChart && (
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">
                {t("answer.scope")}
              </p>
            )}
            <p className="text-sm">
              <a
                href="#apophis"
                className="inline-block py-2 underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              >
                {t("answer.apophis")}
              </a>
            </p>
          </div>
        </div>
        {hasChart && (
          <DistanceChart approaches={approaches} activeId={activeId} onActivate={setActiveId} />
        )}
      </div>
      {hasChart && (
        <ApproachList approaches={approaches} activeId={activeId} onActivate={setActiveId} />
      )}
      <LargeApproaches approaches={large} />
      <ApophisSection />
      <AsteroidFaq />
      <AsteroidSources updatedAt={data?.updatedAt ?? null} />
    </div>
  );
}
