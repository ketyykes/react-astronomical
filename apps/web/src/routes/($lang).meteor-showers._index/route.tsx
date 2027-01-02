import { useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/meteors";

import type { Route } from "./+types/route";
import { MeteorFaq } from "./components/meteor-faq";
import { MeteorStreams } from "./components/meteor-streams";
import { NextShower } from "./components/next-shower";
import { ShowerList } from "./components/shower-list";
import { TonightAnswer } from "./components/tonight-answer";
import { getTonightShower, getUpcomingShowers } from "./upcoming-showers.server";

export function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));

  const now = new Date();
  const showers = getUpcomingShowers(now, city);

  return { city, showers, tonight: getTonightShower(now, city, showers) };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, meteors } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/meteor-showers";

  return buildMeta({
    origin,
    path,
    locale,
    title: meteors.meta.title,
    description: meteors.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: meteors.title, path },
    ]),
  });
}

export default function MeteorShowers({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("meteors");
  const { city, showers, tonight } = loaderData;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="space-y-6 lg:pt-8">
        <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
          {t("title")}
        </h1>
        <CityPicker cityId={city.id} />
        <div className="space-y-4 pt-4">
          <TonightAnswer tonight={tonight} city={city} />
          <NextShower showers={showers} city={city} />
        </div>
      </div>
      <ShowerList showers={showers} city={city} />
      <MeteorStreams showers={showers} city={city} />
      <MeteorFaq />
    </div>
  );
}
