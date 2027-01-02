import { Trans, useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { loadStargazing } from "@/lib/astronomy/stargazing.server";
import { resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/light-pollution";
import "@/locales/texts/sky";
import "@/locales/texts/stargazing";

import type { Route } from "./+types/route";
import { LightPollution } from "./components/light-pollution";
import { NightList } from "./components/night-list";
import { RatingRules } from "./components/rating-rules";
import { StargazingAnswer } from "./components/stargazing-answer";
import { StargazingFaq } from "./components/stargazing-faq";
import { StargazingSources } from "./components/stargazing-sources";

export async function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  return { city, ...(await loadStargazing(new Date(), city)) };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, stargazing } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/stargazing";

  return buildMeta({
    origin,
    path,
    locale,
    title: stargazing.meta.title,
    description: stargazing.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: stargazing.name, path },
    ]),
  });
}

export default function Stargazing({
  loaderData: { city, updatedAt, nights },
}: Route.ComponentProps) {
  const { t } = useTranslation(["stargazing", "cities"]);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance min-[20rem]:break-keep sm:text-5xl sm:leading-tight">
            <Trans
              t={t}
              i18nKey="title"
              values={{ city: t(`cities:${city.id}`) }}
              components={{ wbr: <wbr /> }}
            />
          </h1>
          <CityPicker cityId={city.id} />
        </div>
        <StargazingAnswer nights={nights} updatedAt={updatedAt} city={city} />
      </div>
      <NightList nights={nights} hasForecast={updatedAt !== null} city={city} />
      <LightPollution />
      <RatingRules />
      <StargazingFaq />
      <StargazingSources />
    </div>
  );
}
