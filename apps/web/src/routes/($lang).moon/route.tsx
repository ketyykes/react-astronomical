import { useEffect, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { DateField } from "@/components/date-field";
import { useCityPath } from "@/hooks/use-city-path";
import { useDateParam } from "@/hooks/use-date-param";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";
import { formatDate, formatFullDate, formatMonth } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/lunar";
import "@/locales/texts/moon";
import "@/locales/texts/sky";

import type { Route } from "./+types/route";
import { MonthCalendar } from "./components/month-calendar";
import { MonthTimes } from "./components/month-times";
import { MoonAnswer } from "./components/moon-answer";
import { MoonFaq } from "./components/moon-faq";
import { MoonHero } from "./components/moon-hero";
import { MoonSources } from "./components/moon-sources";
import { MOON_SURFACE_ID, MoonSurface } from "./components/moon-surface";
import { QuarterTable } from "./components/quarter-table";
import { getMoonPage } from "./moon-page.server";

const LINK_CLASS =
  "inline-flex min-h-11 items-center underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";
// 換日期時，月曆也換成那一天的月份
const DATE_RESETS = ["month"];

export function loader({ url, params, context }: Route.LoaderArgs) {
  const page = getMoonPage(new Date(), url.searchParams);
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const t = getI18nInstance(context).getFixedT(locale, "moon");
  const monthName = formatMonth(new Date(page.calendar.month), locale, "UTC");

  return { ...page, monthName, title: t("meta.monthTitle", { month: monthName }) };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, moon } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/moon";

  return buildMeta({
    origin,
    path,
    locale,
    title: loaderData?.title ?? moon.meta.title,
    description: moon.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: moon.name, path },
    ]),
  });
}

export default function Moon({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["moon", "cities"]);
  const { locale } = useLocale();
  const { city, today, tonight, night, neighbors, current, quarters, calendar, years, monthName } =
    loaderData;
  const getCityPath = useCityPath();
  const [date, setDate] = useDateParam(night.date, tonight, DATE_RESETS);

  // 從播放的控制項換到另一天時，按鈕會消失，焦點移到新的答案
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isOpeningRef = useRef(false);
  useEffect(() => {
    if (!isOpeningRef.current) return;
    isOpeningRef.current = false;
    headingRef.current?.focus();
  }, [night.date]);

  function openDate(value: string) {
    isOpeningRef.current = true;
    setDate(value);
  }

  const formatTitleDate = () => {
    const time = new Date(night.date);
    return night.date.slice(0, 4) === today.slice(0, 4)
      ? formatDate(time, locale, "UTC")
      : formatFullDate(time, locale, "UTC");
  };

  return (
    <div className="space-y-12 lg:space-y-16">
      <MoonHero
        page={loaderData}
        isPending={date !== night.date}
        onSelect={openDate}
        links={
          <div className="flex flex-col items-start">
            {/* 月亮旁邊有行星或亮星時，上面已經連到那一刻的星圖 */}
            {!neighbors?.length && (
              <Link
                to={getCityPath(current ? "/sky" : `/sky?date=${night.date}`)}
                className={LINK_CLASS}
              >
                {t("sky")}
              </Link>
            )}
            <a href={`#${MOON_SURFACE_ID}`} className={LINK_CLASS}>
              {t("surface.title")}
            </a>
            <Link to={getCityPath("/moon-landings")} className={LINK_CLASS}>
              {t("landings")}
            </Link>
          </div>
        }
      >
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-24 outline-none text-4xl leading-tight font-bold text-balance break-keep wrap-anywhere sm:text-5xl sm:leading-tight"
        >
          <Trans
            t={t}
            i18nKey={current ? "title.tonight" : "title.other"}
            values={{ city: t(`cities:${city.id}`), date: formatTitleDate() }}
            components={{ wbr: <wbr /> }}
          />
        </h1>
        <CityPicker cityId={city.id} />
        <DateField
          date={date}
          first={FIRST_DATE}
          last={LAST_DATE}
          current={tonight}
          labels={{
            group: t("controls.label"),
            date: t("controls.date"),
            previous: t("controls.previous"),
            next: t("controls.next"),
            current: t("controls.current"),
            submit: t("controls.submit"),
          }}
          resets={DATE_RESETS}
          onChange={setDate}
        />
        <MoonAnswer page={loaderData} />
      </MoonHero>
      <MonthCalendar
        calendar={calendar}
        monthName={monthName}
        today={today}
        tonight={tonight}
        selected={night.date}
        city={city}
      />
      <MonthTimes calendar={calendar} monthName={monthName} selected={night.date} city={city} />
      <QuarterTable quarters={quarters} tonight={tonight} years={years} city={city} />
      <MoonSurface page={loaderData} />
      <MoonFaq />
      <MoonSources />
    </div>
  );
}
