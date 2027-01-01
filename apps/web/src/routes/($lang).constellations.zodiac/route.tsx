import { useTranslation } from "react-i18next";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { CityPicker } from "@/components/city-picker";
import { DateField } from "@/components/date-field";
import { useDateParam } from "@/hooks/use-date-param";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { FIRST_DATE, isSelectableDate, LAST_DATE } from "@/lib/calendar-date";
import { resolveCity } from "@/lib/cities";
import { formatFullDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/sky";
import "@/locales/texts/zodiac";

import type { Route } from "./+types/route";
import { ConstellationTable } from "./components/constellation-table";
import { SunAnswer } from "./components/sun-answer";
import { SunRing } from "./components/sun-ring";
import { ZodiacFaq } from "./components/zodiac-faq";
import { ZodiacSources } from "./components/zodiac-sources";
import { getSunConstellations } from "./sun-constellations.server";

export function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const param = url.searchParams.get("date");
  const date = param !== null && isSelectableDate(param) ? param : null;
  return { city, result: getSunConstellations(date, city, new Date()) };
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, sky, zodiac } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/constellations/zodiac";

  // 選了其他日期時，分頁標題也寫出日期
  let { title } = zodiac.meta;
  if (loaderData && loaderData.result.date !== loaderData.result.today) {
    const { date, constellations: list } = loaderData.result;
    title = zodiac.dayTitle
      .replace("{{date}}", formatFullDate(new Date(date), locale, "UTC"))
      .replace("{{name}}", sky.constellations[list[0].id]);
  }

  return buildMeta({
    origin,
    path,
    locale,
    title,
    description: zodiac.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: common.nav.pages.constellations.name, path: "/constellations" },
      { name: zodiac.name, path },
    ]),
  });
}

export default function Zodiac({ loaderData: { city, result } }: Route.ComponentProps) {
  const { t } = useTranslation(["zodiac", "common", "sky"]);
  const { locale } = useLocale();
  const { date, today, sun, sign, constellations } = result;
  const [selected, setDate] = useDateParam(date, today);
  const isToday = date === today;
  const name = t(`sky:constellations.${constellations[0].id}`);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr]">
        <div className="space-y-6 lg:self-center">
          <div aria-live="polite" className="space-y-3">
            <Breadcrumbs
              parent={{ path: "/constellations", name: t("common:nav.pages.constellations.name") }}
              current={t("name")}
            />
            <h1 className="text-3xl leading-tight font-bold text-balance break-keep min-[22.5rem]:text-4xl sm:text-5xl sm:leading-tight">
              {isToday
                ? t("title", { name })
                : t("dayTitle", { name, date: formatFullDate(new Date(date), locale, "UTC") })}
            </h1>
            <SunAnswer {...result} />
          </div>
          <div className="space-y-4 print:hidden">
            <DateField
              date={selected}
              first={FIRST_DATE}
              last={LAST_DATE}
              current={today}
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
            <CityPicker cityId={city.id} label={t("cityLabel")} />
          </div>
        </div>
        <SunRing sun={sun} constellation={constellations[0].id} sign={sign} />
      </div>
      <ConstellationTable constellations={constellations} isToday={isToday} city={city} />
      <ZodiacFaq />
      <ZodiacSources />
    </div>
  );
}
