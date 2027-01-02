import { Trans, useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { ConstellationSources } from "@/components/constellation-sources";
import { DateField } from "@/components/date-field";
import { TonightOutlook } from "@/components/tonight-outlook";
import { useDateParam } from "@/hooks/use-date-param";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getTonightDate } from "@/lib/astronomy/moon.server";
import { getTonightOutlook } from "@/lib/astronomy/tonight-outlook.server";
import { getAfternoon } from "@/lib/astronomy/tonight.server";
import { FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { formatDate, formatFullDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { getForecast, QUICK_WAIT_MS } from "@/lib/weather.server";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/constellations";
import "@/locales/texts/star-guide";
import "@/locales/texts/sky";
import "@/locales/texts/tonight";

import type { Route } from "./+types/route";
import { ConstellationAtlas } from "./components/constellation-atlas";
import { ConstellationBrowser } from "./components/constellation-browser";
import { ListAnswer } from "./components/list-answer";
import { StarPatterns } from "./components/star-patterns";
import { TonightObjects } from "./components/tonight-objects";
import { getConstellationList } from "./constellation-list.server";
import { getStarGuide } from "./star-guide.server";

// 沒有預報時，推薦的星座以整晚為準
const WHOLE_NIGHT = { stage: "before", verdict: null, window: null } as const;

export async function loader({ url, params }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const now = new Date();
  const tonight = getTonightDate(now, city);
  const param = url.searchParams.get("date");
  const date = param !== null && isSelectableDate(param) ? param : tonight;
  if (date !== tonight) {
    const afternoon = getAfternoon(date, city);
    return {
      city,
      tonight,
      date,
      // 雲量只有未來幾天的預報，其他日期不寫
      outlook: null,
      list: getConstellationList(afternoon, city, locale, WHOLE_NIGHT),
      guide: getStarGuide(afternoon, city, locale),
    };
  }

  const forecast = await getForecast(city, now, QUICK_WAIT_MS);
  const outlook = getTonightOutlook(now, city, forecast);
  return {
    city,
    tonight,
    date,
    outlook,
    list: getConstellationList(now, city, locale, outlook),
    guide: getStarGuide(now, city, locale),
  };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { cities, common, constellations } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/constellations";

  return buildMeta({
    origin,
    path,
    locale,
    // 選了其他日期時，分頁標題也寫出日期
    title:
      loaderData && loaderData.date !== loaderData.tonight
        ? constellations.title.other
            .replaceAll("<wbr/>", "")
            .replace("{{city}}", cities[loaderData.city.id])
            .replace("{{date}}", formatFullDate(new Date(loaderData.date), locale, "UTC"))
        : constellations.meta.title,
    description: constellations.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: constellations.name, path },
    ]),
  });
}

export default function Constellations({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["constellations", "cities"]);
  const { locale } = useLocale();
  const { city, tonight, date, outlook, list, guide } = loaderData;
  const [selected, setDate] = useDateParam(date, tonight);
  const isTonight = date === tonight;

  function formatTitleDate(): string {
    const isThisYear = date.slice(0, 4) === tonight.slice(0, 4);
    return (isThisYear ? formatDate : formatFullDate)(new Date(date), locale, "UTC");
  }

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-[5fr_7fr] lg:pt-8">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance max-[21rem]:text-3xl min-[20rem]:break-keep sm:text-5xl sm:leading-tight">
            <Trans
              t={t}
              i18nKey={isTonight ? "title.tonight" : "title.other"}
              values={{ city: t(`cities:${city.id}`), date: formatTitleDate() }}
              components={{ wbr: <wbr /> }}
            />
          </h1>
          <CityPicker cityId={city.id} />
          <DateField
            date={selected}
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
            onChange={setDate}
          />
        </div>
        <div className="space-y-4">
          {outlook && <TonightOutlook outlook={outlook} city={city} />}
          <ListAnswer list={list} city={city} date={isTonight ? null : date} />
        </div>
      </div>
      <ConstellationAtlas list={list} city={city} isTonight={isTonight} />
      <StarPatterns patterns={guide.patterns} city={city} isTonight={isTonight} />
      <ConstellationBrowser list={list} city={city} isTonight={isTonight} />
      <TonightObjects objects={guide.objects} city={city} isTonight={isTonight} />
      <ConstellationSources />
    </div>
  );
}
