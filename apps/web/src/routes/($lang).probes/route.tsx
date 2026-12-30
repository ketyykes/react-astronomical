import { useTranslation } from "react-i18next";

import { FutureMissions } from "@/components/future-missions";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getProbeStatuses } from "@/lib/astronomy/probes.server";
import { getFutureMissions } from "@/lib/missions/future-missions";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/future-missions";
import "@/locales/texts/probes";

import type { Route } from "./+types/route";
import { MessageTimeline } from "./components/message-timeline";
import { ProbeAnswer } from "./components/probe-answer";
import { ProbeFaq } from "./components/probe-faq";
import { ProbeList } from "./components/probe-list";
import { ProbeMap } from "./components/probe-map";
import { ProbeSources } from "./components/probe-sources";
import { SunOdometer } from "./components/sun-odometer";

export function loader() {
  const now = new Date();
  return { now, probes: getProbeStatuses(now), future: getFutureMissions("probes", now) };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, probes } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/probes";

  return buildMeta({
    origin,
    path,
    locale,
    title: probes.meta.title,
    description: probes.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: probes.name, path },
    ]),
  });
}

export default function Probes({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("probes");
  const { now, probes } = loaderData;
  // 由遠到近排列；航海家一號最遠也最快，永遠是第一筆
  const [voyager1] = probes;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-10 lg:pt-8">
        <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr]">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
          <ProbeAnswer probe={voyager1} />
        </div>
        <SunOdometer probe={voyager1} now={now} />
      </div>
      <ProbeMap probes={probes} />
      <ProbeList probes={probes} now={now} />
      <MessageTimeline probe={voyager1} />
      <FutureMissions topic="probes" ids={loaderData.future} />
      <ProbeFaq />
      <ProbeSources />
    </div>
  );
}
