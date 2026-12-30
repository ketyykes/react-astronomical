import { cn } from "@react-astronomical/ui/lib/utils";
import { useTranslation } from "react-i18next";
import { data, Link } from "react-router";

import { AdjacentLinks } from "@/components/adjacent-links";
import { CalendarLinks } from "@/components/calendar-links";
import { CityPicker } from "@/components/city-picker";
import { ContentSection } from "@/components/content-section";
import { YearNavigation } from "@/components/year-navigation";
import { useCityPath } from "@/hooks/use-city-path";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { getSolarTerms, getSolarTermsOn } from "@/lib/astronomy/solar-terms.server";
import { getCalendarYear, parseCalendarYear } from "@/lib/astronomy/year-events";
import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { getRegionName } from "@/lib/world/region";
import resources from "@/locales";
import "@/locales/texts/calendar";
import "@/locales/texts/cities";
import "@/locales/texts/eclipses";
import "@/locales/texts/events";
import "@/locales/texts/meteors";
import "@/locales/texts/planets";

import type { Route } from "./+types/route";
import { Highlights } from "./components/highlights";
import { MonthList } from "./components/month-list";
import { SolarTerms } from "./components/solar-terms";
import { getSummaryTexts, TEXT_NAMESPACES } from "./event-text";
import { getYearCalendar } from "./year-calendar.server";

// 列印時縮小共用區塊的標題、說明與間距，整年才放得進兩頁
const PRINT_CLASS =
  "print:space-y-2 print:[&_h2]:text-lg print:[&_h2+p]:mt-1 print:[&_h2+p]:max-w-none print:[&_h2+p]:text-[8pt] print:[&_h2+p]:leading-tight print:[&_section]:gap-y-2 print:[&_section]:pt-2";

export function loader({ url, params, context }: Route.LoaderArgs) {
  const year = parseCalendarYear(params.year);
  if (!year) throw data(null, { status: 404 });

  const city = resolveCity(url.searchParams.get("city"));
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const i18n = getI18nInstance(context);
  const t = i18n.getFixedT(locale, TEXT_NAMESPACES);
  const calendar = getYearCalendar(year, city, (code) =>
    getRegionName(i18n.getFixedT(locale, "regions"), code, locale),
  );
  const now = new Date();
  const today = getLocalDate(now, city.timeZone);
  // 12 月起預設看下一年，今年與下一年的頁面都寫現在的節氣
  const isCurrentYear = year === Number(today.slice(0, 4)) || year === getCalendarYear(now, city);
  const [world, inCity] = getSummaryTexts(year, calendar.summary, { t, locale, city });

  return {
    ...calendar,
    terms: getSolarTerms(year),
    today,
    currentTerms: isCurrentYear ? getSolarTermsOn(today, city.timeZone) : null,
    year,
    city,
    // 英文句子之間需要空格，中文不用
    summary: [world, inCity].join(locale === "en" ? " " : ""),
    page: {
      name: t("calendar:year.title", { year }),
      title: t("calendar:year.meta.title", { year }),
      // 不提所選城市，與正式網址一致
      description: t("calendar:year.meta.description", { year, summary: world }),
    },
  };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  // 找不到時由錯誤頁接手，沒有資料
  if (!loaderData) return [];

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { name, title, description } = loaderData.page;
  const origin = getOrigin(matches);
  const path = `/calendar/${params.year}`;

  return buildMeta({
    origin,
    path,
    locale,
    title,
    description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: resources[locale].common.site.name, path: "/" },
      { name, path },
    ]),
  });
}

export default function YearCalendar({ loaderData, matches }: Route.ComponentProps) {
  const { t } = useTranslation(["calendar", "cities"]);
  const { year, city, summary, highlights, months, terms, today, currentTerms, page } = loaderData;
  const getCityPath = useCityPath();
  const previousYear = parseCalendarYear(String(year - 1));
  const nextYear = parseCalendarYear(String(year + 1));

  return (
    <div className={cn("space-y-12 lg:space-y-16", PRINT_CLASS)}>
      <div className="space-y-6 lg:pt-8 print:space-y-2 print:pt-0">
        <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight print:text-2xl">
          {page.name}
        </h1>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 print:hidden">
          <CityPicker cityId={city.id} />
          <YearNavigation
            label={t("navigation.switch")}
            path="/calendar"
            previousYear={previousYear}
            nextYear={nextYear}
          />
        </div>
        <p className="max-w-prose pt-4 text-lg leading-relaxed text-pretty print:max-w-none print:pt-0 print:text-xs">
          {summary}
        </p>
        <Link
          to={getCityPath(`/moon/${year}`)}
          className="inline-flex min-h-11 items-center underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2 print:hidden"
        >
          {t("year.fullMoons", { year })}
        </Link>
      </div>
      <Highlights year={year} events={highlights} city={city} />
      <MonthList months={months} city={city} />
      <div className="space-y-12 lg:space-y-16 print:hidden">
        <SolarTerms
          year={year}
          terms={terms}
          today={today}
          currentTerms={currentTerms}
          city={city}
        />
        <ContentSection
          title={t("subscribe.title", { city: t(`cities:${city.id}`) })}
          note={t("subscribe.note", { year })}
        >
          <CalendarLinks city={city} origin={getOrigin(matches)} />
        </ContentSection>
        <AdjacentLinks
          label={t("navigation.label")}
          previous={
            previousYear
              ? {
                  path: `/calendar/${previousYear}`,
                  label: t("navigation.previous"),
                  name: t("year.title", { year: previousYear }),
                }
              : null
          }
          next={
            nextYear
              ? {
                  path: `/calendar/${nextYear}`,
                  label: t("navigation.next"),
                  name: t("year.title", { year: nextYear }),
                }
              : null
          }
        />
      </div>
    </div>
  );
}
