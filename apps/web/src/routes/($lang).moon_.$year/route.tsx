import { useTranslation } from "react-i18next";
import { data } from "react-router";

import { AdjacentLinks } from "@/components/adjacent-links";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CityPicker } from "@/components/city-picker";
import { YearNavigation } from "@/components/year-navigation";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { parseMoonYear } from "@/lib/astronomy/moon-years";
import { resolveCity } from "@/lib/cities";
import { formatMoonDistance } from "@/lib/format-moon-distance";
import { formatDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/lunar";
import "@/locales/texts/moon-year";

import type { Route } from "./+types/route";
import { MoonComparison } from "./components/moon-comparison";
import { MoonList } from "./components/moon-list";
import { MoonYearAnswer } from "./components/moon-year-answer";
import { MoonYearFaq } from "./components/moon-year-faq";
import { MoonYearSources } from "./components/moon-year-sources";
import { getMoonYearPage, TEXT_NAMESPACES } from "./moon-year-page.server";

// 資料夾名稱的底線讓這一頁不是月相頁的下層。月相頁改名為 _index 的話，
// /embed/moon 會先被當成語言是 embed 的月相頁，嵌入小工具就找不到
export function loader({ url, params, context }: Route.LoaderArgs) {
  const year = parseMoonYear(params.year);
  if (!year) throw data(null, { status: 404 });

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const t = getI18nInstance(context).getFixedT(locale, TEXT_NAMESPACES);
  return {
    ...getMoonYearPage(year, resolveCity(url.searchParams.get("city")), t),
    meta: {
      name: t("title", { year }),
      title: t("meta.title", { year }),
      description: t("meta.description", { year }),
    },
  };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  // 找不到時由錯誤頁接手，沒有資料
  if (!loaderData) return [];

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common } = resources[locale];
  const { name, title, description } = loaderData.meta;
  const origin = getOrigin(matches);
  const path = `/moon/${params.year}`;

  return buildMeta({
    origin,
    path,
    locale,
    title,
    description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: common.nav.pages.moon.name, path: "/moon" },
      { name, path },
    ]),
  });
}

export default function MoonYear({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["moon-year", "cities", "common"]);
  const { locale } = useLocale();
  const { year, city, fullMoons, newMoons, midAutumn } = loaderData;
  const previousYear = parseMoonYear(String(year - 1));
  const nextYear = parseMoonYear(String(year + 1));
  const cityName = t(`cities:${city.id}`);
  const festival = formatDate(new Date(midAutumn.date), locale, "UTC", "short");

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <div className="space-y-3">
            <Breadcrumbs
              parent={{ path: "/moon", name: t("common:nav.pages.moon.name") }}
              current={t("title", { year })}
            />
            <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
              {t("title", { year })}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4 print:hidden">
            <CityPicker cityId={city.id} />
            <YearNavigation
              label={t("navigation.switch")}
              path="/moon"
              previousYear={previousYear}
              nextYear={nextYear}
            />
          </div>
          <MoonYearAnswer page={loaderData} />
        </div>
        <MoonComparison page={loaderData} />
      </div>
      <MoonList
        title={t("full.title")}
        note={t("full.note", { city: cityName })}
        rows={fullMoons.map((moon) => ({
          moon,
          tags: moon.tags.map((tag) => t(`full.tags.${tag}`, { date: festival })),
          distance: formatMoonDistance(moon.distanceKm, locale),
        }))}
        hasDistance
        city={city}
      />
      <MoonList
        title={t("new.title")}
        note={t("new.note")}
        rows={newMoons.map((moon) => ({ moon, tags: [] }))}
        city={city}
      />
      <MoonYearFaq />
      <MoonYearSources year={year} />
      <AdjacentLinks
        label={t("navigation.label")}
        previous={
          previousYear
            ? {
                path: `/moon/${previousYear}`,
                label: t("navigation.previous"),
                name: t("title", { year: previousYear }),
              }
            : null
        }
        next={
          nextYear
            ? {
                path: `/moon/${nextYear}`,
                label: t("navigation.next"),
                name: t("title", { year: nextYear }),
              }
            : null
        }
      />
    </div>
  );
}
