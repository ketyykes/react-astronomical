import { useTranslation } from "react-i18next";

import { DEFAULT_LOCALE, parseLocalePrefix, type Locale } from "@/i18n/config";
import { loadResource } from "@/lib/agent/define-resource.server";
import { AGENT_RESOURCES } from "@/lib/agent/resources.server";
import { tonight } from "@/lib/agent/resources/tonight.server";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/developers";

import type { Route } from "./+types/route";
import { CalendarGuide, MarkdownGuide, McpGuide, WidgetGuide } from "./components/agent-guide";
import { ApiExample, ResponseFormat } from "./components/api-guide";
import { EndpointList, ParameterList } from "./components/endpoint-list";
import { DataSources, UsageNotes } from "./components/usage-notes";

/** 節錄 /api/v1/tonight 此刻的回應，範例不會和實際格式脫節 */
async function getResponseExample(locale: Locale, origin: string) {
  const { data, meta } = (await loadResource(tonight, { city: "taipei", lang: locale }, origin))!;
  const { city, sunset, sunrise, moon } = data;
  return JSON.stringify({ data: { city, sunset, sunrise, moon }, meta }, null, 2);
}

export async function loader({ url, params }: Route.LoaderArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const sources = AGENT_RESOURCES.flatMap((resource) => resource.sources);

  return {
    origin: url.origin,
    response: await getResponseExample(locale, url.origin),
    endpoints: AGENT_RESOURCES.map(({ slug, path, input, example }) => ({
      slug,
      path,
      example,
      parameters: Object.keys(input.shape),
    })),
    sources: [...new Map(sources.map((source) => [source.url, source])).values()],
  };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, developers } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/developers";

  return buildMeta({
    origin,
    path,
    locale,
    title: developers.meta.title,
    description: developers.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: developers.title, path },
    ]),
  });
}

export default function Developers({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("developers");
  const { origin, response, endpoints, sources } = loaderData;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
          {t("title")}
        </h1>
        <p className="text-lg leading-relaxed text-pretty">{t("intro")}</p>
      </div>
      <ApiExample origin={origin} response={response} />
      <EndpointList endpoints={endpoints} />
      <ParameterList endpoints={endpoints} />
      <ResponseFormat />
      <MarkdownGuide origin={origin} />
      <McpGuide origin={origin} />
      <CalendarGuide origin={origin} />
      <WidgetGuide />
      <UsageNotes />
      <DataSources sources={sources} />
    </div>
  );
}
