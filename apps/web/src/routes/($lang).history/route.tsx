import { useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/history";

import type { Route } from "./+types/route";
import { HistoryAnswer } from "./components/history-answer";
import { HistoryYear } from "./components/history-year";
import { getHistoryPage } from "./history-page.server";

export function loader({ url, params }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  return { city, ...getHistoryPage(new Date(), city, locale) };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, history, share } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/history";

  return buildMeta({
    origin,
    path,
    locale,
    title: history.meta.title,
    description: history.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: share.probes.title, path: "/probes" },
      { name: history.name, path },
    ]),
  });
}

export default function History({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["history", "share"]);
  const { city, date, events, next, list } = loaderData;
  const isToday = events.length > 0;

  return (
    <div className="space-y-12 lg:space-y-16 print:space-y-6">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8 print:pt-0">
        <div className="space-y-6">
          <div className="space-y-3">
            <Breadcrumbs
              parent={{ path: "/probes", name: t("share:probes.title") }}
              current={t("name")}
            />
            <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              {t("title")}
            </h1>
          </div>
          <div className="print:hidden">
            <CityPicker cityId={city.id} label={t("cityLabel")} />
          </div>
        </div>
        <HistoryAnswer date={date} events={events} next={next} />
      </div>
      <HistoryYear
        list={list}
        marked={{
          ids: (isToday ? events : next.events).map(({ id }) => id),
          label: t(isToday ? "list.today" : "list.next"),
        }}
      />
    </div>
  );
}
