import { Trans, useTranslation } from "react-i18next";
import { data } from "react-router";

import { AdjacentLinks } from "@/components/adjacent-links";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { DateField } from "@/components/date-field";
import { SunSpotSources } from "@/components/sun-spot-sources";
import { useDateParam } from "@/hooks/use-date-param";
import { useLocale } from "@/hooks/use-locale";
import { useToday } from "@/hooks/use-today";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { FIRST_DATE, LAST_DATE } from "@/lib/calendar-date";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { getSpotAccess } from "@/lib/sun-spots/notices";
import { getSpot } from "@/lib/sun-spots/sightings.server";
import { formatWhen, getSpotPath, TAIWAN_TIME_ZONE } from "@/lib/sun-spots/spot-format";
import { getForecast, QUICK_WAIT_MS } from "@/lib/weather.server";
import resources from "@/locales";
import "@/locales/texts/sky";
import "@/locales/texts/sun";
import "@/locales/texts/sun-spots";

import type { Route } from "./+types/route";
import { SkylineFigure } from "./components/skyline-figure";
import { SpotAnswer } from "./components/spot-answer";
import { SpotNotices } from "./components/spot-notices";
import { SpotPlace } from "./components/spot-place";
import { YearTable } from "./components/year-table";
import { getSpotDetails, needsForecast } from "./spot-details.server";

export async function loader({ url, params }: Route.LoaderArgs) {
  const spot = getSpot(params.spot);
  if (!spot) throw data(null, { status: 404 });

  const now = new Date();
  const date = url.searchParams.get("date");
  const forecast = needsForecast(spot, now, date)
    ? await getForecast(spot, now, QUICK_WAIT_MS)
    : null;
  return getSpotDetails(spot, now, date, forecast);
}

export function meta({ params, matches, loaderData }: Route.MetaArgs) {
  // 找不到時由錯誤頁接手，沒有資料
  if (!loaderData) return [];

  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, sun, "sun-spots": spots } = resources[locale];
  const origin = getOrigin(matches);
  const { id, kind } = loaderData;
  const path = `/sun/taiwan/${id}`;
  const { name, place } = spots.spots[id];
  const fill = (text: string) => text.replace("{{name}}", name).replace("{{place}}", place);

  return buildMeta({
    origin,
    path,
    locale,
    title: fill(spots.spot.meta[kind].title),
    description: fill(spots.spot.meta[kind].description),
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: sun.name, path: "/sun" },
      { name: spots.name, path: "/sun/taiwan" },
      { name, path },
    ]),
  });
}

export default function SunSpot({ loaderData: details }: Route.ComponentProps) {
  const { t } = useTranslation(["sun-spots", "common"]);
  const { locale } = useLocale();
  const { id, kind, now, date, nextDate, selectedDate, previous, next } = details;
  const today = useToday(now, TAIWAN_TIME_ZONE);
  const [selected, setDate] = useDateParam(date, nextDate);
  const name = t(`spots.${id}.name`);
  const isClosed = getSpotAccess(details.notices) === "closed";

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <div className="space-y-3">
            <Breadcrumbs
              parent={{ path: getSpotPath(selectedDate), name: t("name") }}
              current={name}
            />
            <h1 className="text-4xl leading-tight font-bold text-balance min-[20rem]:break-keep sm:text-5xl sm:leading-tight">
              <Trans
                t={t}
                i18nKey={`spot.title.${kind}`}
                values={{ name, when: formatWhen(date, today, t, locale) }}
                components={{ wbr: <wbr /> }}
              />
            </h1>
          </div>
          <DateField
            date={selected}
            first={FIRST_DATE}
            last={LAST_DATE}
            current={nextDate}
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
          {/* 整個封閉時先說不能去，時刻在後 */}
          {isClosed && <SpotNotices notices={details.notices} />}
          <SpotAnswer details={details} />
          {!isClosed && <SpotNotices notices={details.notices} />}
        </div>
        <SkylineFigure details={details} />
      </div>
      <YearTable details={details} />
      <SpotPlace details={details} />
      <AdjacentLinks
        label={t("spot.adjacent.label")}
        previous={{
          path: getSpotPath(selectedDate, previous),
          label: t("spot.adjacent.previous"),
          name: t(`spots.${previous}.name`),
        }}
        next={{
          path: getSpotPath(selectedDate, next),
          label: t("spot.adjacent.next"),
          name: t(`spots.${next}.name`),
        }}
      />
      <SunSpotSources />
    </div>
  );
}
