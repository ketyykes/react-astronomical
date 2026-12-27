import { Trans, useTranslation } from "react-i18next";

import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getIssOrbit, type IssOrbit } from "@/lib/astronomy/iss-orbit.server";
import { getIssPasses, getPassTrack, type IssPass } from "@/lib/astronomy/iss-passes.server";
import { getChartTrack, getSkyChartAt } from "@/lib/astronomy/sky-chart.server";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { type City, resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";

import type { Route } from "./+types/route";
import { IssAnswer } from "./components/iss-answer";
import { IssFaq } from "./components/iss-faq";
import { IssSource } from "./components/iss-source";
import { PassChart } from "./components/pass-chart";
import { PassTable } from "./components/pass-table";

/** 過境最高點那一刻的星圖與路徑 */
function getPassChart(pass: IssPass, city: City, orbit: IssOrbit) {
  const { time } = pass.peak;
  return {
    pass,
    sky: getSkyChartAt(time, city),
    moon: getTonight(time, city).moon,
    track: getChartTrack(getPassTrack(pass, city, orbit), pass.peak),
  };
}

export async function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const now = new Date();
  const orbit = await getIssOrbit(now);
  if (!orbit) {
    return { city, now, forecast: null };
  }

  const passes = getIssPasses(now, city, orbit);
  const [next] = passes;
  return {
    city,
    now,
    forecast: {
      orbitEpoch: orbit.epoch,
      passes,
      chart: next ? getPassChart(next, city, orbit) : null,
    },
  };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, iss } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/iss";

  return buildMeta({
    origin,
    path,
    locale,
    title: iss.meta.title,
    description: iss.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: iss.name, path },
    ]),
  });
}

export default function Iss({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["iss", "cities"]);
  const { city, now, forecast } = loaderData;
  const chart = forecast?.chart;
  const answer = <IssAnswer passes={forecast?.passes ?? null} now={now} city={city} />;

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance break-keep sm:text-5xl sm:leading-tight">
            {forecast ? (
              <Trans
                t={t}
                i18nKey="title"
                values={{ city: t(`cities:${city.id}`) }}
                components={{ wbr: <wbr /> }}
              />
            ) : (
              t("name")
            )}
          </h1>
          {forecast && <CityPicker cityId={city.id} />}
          {chart && answer}
        </div>
        {/* 沒有星圖時，由答案補上右欄 */}
        {chart ? <PassChart {...chart} city={city} /> : answer}
      </div>
      {forecast && forecast.passes.length > 0 && <PassTable passes={forecast.passes} city={city} />}
      <IssFaq />
      {forecast && <IssSource orbitEpoch={forecast.orbitEpoch} city={city} />}
    </div>
  );
}
