import { useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { SunSpotSources } from "@/components/sun-spot-sources";
import { useToday } from "@/hooks/use-today";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";
import resources from "@/locales";
import "@/locales/texts/sun";
import "@/locales/texts/sun-spots";

import type { Route } from "./+types/route";
import { DateControls } from "./components/date-controls";
import { SpotGroupList } from "./components/spot-group-list";
import { SpotsAnswer } from "./components/spots-answer";
import { SpotsFaq } from "./components/spots-faq";
import { getSpotList } from "./spot-list.server";

export function loader({ url }: Route.LoaderArgs) {
  return getSpotList(new Date(), url.searchParams.get("date"));
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, sun, "sun-spots": spots } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/sun/taiwan";

  return buildMeta({
    origin,
    path,
    locale,
    title: spots.meta.title,
    description: spots.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: sun.name, path: "/sun" },
      { name: spots.name, path },
    ]),
  });
}

export default function SunSpots({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["sun-spots", "sun"]);
  const { now, date, nextDate, newYear, newYearSunrise, sunrise, sunset } = loaderData;
  const today = useToday(now, TAIWAN_TIME_ZONE);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <div className="space-y-6">
          <div className="space-y-3">
            <Breadcrumbs parent={{ path: "/sun", name: t("sun:name") }} current={t("name")} />
            <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              {t("title")}
            </h1>
          </div>
          <DateControls date={date} nextDate={nextDate} newYear={newYear} />
        </div>
        <SpotsAnswer sunrise={sunrise} today={today} now={now} />
      </div>
      <SpotGroupList group={sunrise} today={today} selectedDate={date} />
      <SpotGroupList group={sunset} today={today} selectedDate={date} />
      <SpotsFaq newYear={newYear} sunrise={newYearSunrise} />
      <SunSpotSources />
    </div>
  );
}
