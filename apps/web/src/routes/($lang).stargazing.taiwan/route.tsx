import { Trans, useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { FaqSection } from "@/components/faq-section";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { loadSpotNights } from "@/lib/stargazing-spots/spot-nights.server";
import resources from "@/locales";
import "@/locales/texts/sky";
import "@/locales/texts/stargazing";
import "@/locales/texts/stargazing-spots";

import type { Route } from "./+types/route";
import { SpotsAnswer } from "./components/spots-answer";
import { SpotsList } from "./components/spots-list";
import { SpotsSources } from "./components/spots-sources";

const PARK_RULES = "https://glrs.nantou.gov.tw/LawContent.aspx?id=GL000555";
const QUESTIONS = {
  certified: {
    places: "https://darksky.org/what-we-do/international-dark-sky-places/all-places/",
    types: "https://darksky.org/what-we-do/international-dark-sky-places/",
  },
  when: { moon: "/moon", milkyWay: "/milky-way", meteors: "/meteor-showers" },
  lights: { hehuan: PARK_RULES },
};

export function loader() {
  return loadSpotNights(new Date());
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, stargazing, "stargazing-spots": spots } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/stargazing/taiwan";

  return buildMeta({
    origin,
    path,
    locale,
    title: spots.meta.title,
    description: spots.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: stargazing.name, path: "/stargazing" },
      { name: spots.name, path },
    ]),
  });
}

export default function StargazingSpots({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["stargazing-spots", "stargazing"]);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <div className="space-y-3">
          <Breadcrumbs
            parent={{ path: "/stargazing", name: t("stargazing:name") }}
            current={t("name")}
          />
          <h1 className="text-4xl leading-tight font-bold text-balance min-[20rem]:break-keep sm:text-5xl sm:leading-tight">
            <Trans t={t} i18nKey="title" components={{ wbr: <wbr /> }} />
          </h1>
        </div>
        <SpotsAnswer nights={loaderData} />
      </div>
      <SpotsList nights={loaderData} />
      <FaqSection namespace="stargazing-spots" questions={QUESTIONS} />
      <SpotsSources />
    </div>
  );
}
