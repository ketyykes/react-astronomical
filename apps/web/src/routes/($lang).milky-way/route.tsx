import { useMemo } from "react";
import { Trans, useTranslation } from "react-i18next";
import type { ShouldRevalidateFunctionArgs } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { DateField } from "@/components/date-field";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getMilkyWayNights, getTonightDate, YEAR_NIGHTS } from "@/lib/astronomy/milky-way";
import { resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/milky-way";
import "@/locales/texts/sky";

import type { Route } from "./+types/route";
import { MilkyWayAnswer } from "./components/milky-way-answer";
import { MilkyWayFaq } from "./components/milky-way-faq";
import { MilkyWayGuide } from "./components/milky-way-guide";
import { MilkyWaySky } from "./components/milky-way-sky";
import { MilkyWaySources } from "./components/milky-way-sources";
import { MonthList } from "./components/month-list";
import { NightDetail } from "./components/night-detail";
import { YearChart } from "./components/year-chart";
import { useSelectedNight } from "./use-selected-night";

export function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const now = new Date();
  return { city, now, first: getTonightDate(now, city) };
}

// 選日期只改變網址，整年都在瀏覽器裡算好了，不必重新請求
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  const isSamePage =
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.searchParams.get("city") === nextUrl.searchParams.get("city");
  return !isSamePage && defaultShouldRevalidate;
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, "milky-way": page } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/milky-way";

  return buildMeta({
    origin,
    path,
    locale,
    title: page.meta.title,
    description: page.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: page.name, path },
    ]),
  });
}

export default function MilkyWay({ loaderData: { city, now, first } }: Route.ComponentProps) {
  const { t } = useTranslation(["milky-way", "cities"]);
  const { locale } = useLocale();
  // 伺服器與瀏覽器各算一次約 2 毫秒，比傳送整年的結果省
  const nights = useMemo(() => getMilkyWayNights(first, YEAR_NIGHTS, city), [first, city]);
  const selection = useSelectedNight(nights);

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
        <MilkyWayAnswer nights={nights} city={city} now={now} />
      </div>
      <MilkyWaySky nights={nights} index={selection.index} city={city} />
      <section aria-labelledby="chart-title" className="border-t pt-8">
        <h2 id="chart-title" className="text-2xl font-bold">
          {t("chart.title")}
        </h2>
        <div className="mt-3 mb-6 max-w-prose space-y-1 text-sm leading-relaxed text-pretty text-muted-foreground">
          <p>
            {[
              t(nights[0].reason === "low" ? "chart.captionLow" : "chart.caption"),
              t("chart.shades"),
            ].join(locale === "en" ? " " : "")}
          </p>
          {/* 只有能操作時才說明怎麼操作 */}
          <p data-md-skip className="noscript:hidden print:hidden">
            {t("chart.hint")}
          </p>
        </div>
        <YearChart selection={selection} />
        <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr]">
          <DateField
            date={selection.night.date}
            first={nights[0].date}
            last={nights.at(-1)!.date}
            current={nights[0].date}
            labels={{
              group: t("controls.label"),
              date: t("controls.date"),
              previous: t("controls.previous"),
              next: t("controls.next"),
              current: t("controls.tonight"),
              submit: t("controls.submit"),
            }}
            onChange={(date) => selection.moveTo(nights.findIndex((night) => night.date === date))}
          />
          <NightDetail night={selection.night} city={city} />
        </div>
        <p className="mt-8 max-w-prose text-sm leading-relaxed text-pretty text-muted-foreground">
          {t("chart.rules")}
        </p>
      </section>
      <MonthList nights={nights} city={city} />
      <MilkyWayGuide isSouth={city.latitude < 0} />
      <MilkyWayFaq />
      <MilkyWaySources />
    </div>
  );
}
