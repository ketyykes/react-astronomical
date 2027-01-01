import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getAuroraForecast } from "@/lib/aurora/aurora-forecast.server";
import { getPlaceClimate, STORM_DAYS } from "@/lib/aurora/climate.server";
import { getCoastline } from "@/lib/aurora/coastline";
import { getDisplayKp } from "@/lib/aurora/display-kp";
import {
  AURORA_PLACES,
  type AuroraPlace,
  type AuroraPlaceId,
  resolveAuroraPlace,
} from "@/lib/aurora/places";
import type { Hemisphere } from "@/lib/aurora/polar-map";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/aurora";

import type { Route } from "./+types/route";
import { AuroraAnswer } from "./components/aurora-answer";
import { AuroraFaq } from "./components/aurora-faq";
import { AuroraFigure } from "./components/aurora-figure";
import { AuroraHero } from "./components/aurora-hero";
import { AuroraNights } from "./components/aurora-nights";
import { AuroraSources } from "./components/aurora-sources";
import { KpChart } from "./components/kp-chart";
import { MonthGuide } from "./components/month-guide";
import { OutlookTable } from "./components/outlook-table";
import { type ClimateSummary, PlaceComparison } from "./components/place-comparison";
import { PlacePicker } from "./components/place-picker";
import { getDarkArea } from "./dark-area.server";
import { getLocalNights, getSkyTime } from "./local-nights.server";

const DAY = 86_400_000;

/** 網址沒有指定半球時，使用所選地點所在的半球 */
function resolveHemisphere(value: string | null, place: AuroraPlace): Hemisphere {
  if (value === "north" || value === "south") {
    return value;
  }
  return place.latitude > 0 ? "north" : "south";
}

/** 比較表只需要每個地點的期間與最好的月份 */
function getClimateSummaries(): Record<AuroraPlaceId, ClimateSummary> {
  return Object.fromEntries(
    AURORA_PLACES.map(({ id }) => {
      const { season, best } = getPlaceClimate(id);
      return [id, { season, best }];
    }),
  ) as Record<AuroraPlaceId, ClimateSummary>;
}

export async function loader({ url }: Route.LoaderArgs) {
  const place = resolveAuroraPlace(url.searchParams.get("place"));
  const hemisphere = resolveHemisphere(url.searchParams.get("hemisphere"), place);
  const now = new Date();
  const { kp, nowcast, warnings, map, outlook, weatherUpdatedAt, nights } = await getAuroraForecast(
    now,
    place,
  );

  const local = getLocalNights({ nights, map }, place, now);

  return {
    place,
    hemisphere,
    now,
    // 圖從昨天開始，更早的不必傳給瀏覽器；兩天足以涵蓋各時區的昨天
    kp: kp && {
      ...kp,
      periods: kp.periods.filter(({ end }) => now.getTime() - end.getTime() < 2 * DAY),
    },
    nowcast,
    warnings,
    // 海岸線與天黑的範圍在伺服器算好，瀏覽器不必下載世界地圖
    map: map && {
      observedAt: map.observedAt,
      forecastAt: map.forecastAt,
      areas: map.areas[hemisphere],
      coastline: getCoastline(hemisphere),
      darkArea: getDarkArea(now, hemisphere),
    },
    outlook,
    weatherUpdatedAt,
    local,
    skyTime: getSkyTime(nights[local.tonight], now),
    climate: getPlaceClimate(place.id),
    climates: getClimateSummaries(),
    stormYears: STORM_DAYS.years,
  };
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, aurora } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/aurora";

  return buildMeta({
    origin,
    path,
    locale,
    title: aurora.meta.title,
    description: aurora.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: aurora.name, path },
    ]),
  });
}

export default function Aurora({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation("aurora");
  const { place, hemisphere, now, kp, nowcast, warnings, map, outlook, local, climate } =
    loaderData;
  // 全部取不到時，開頭的答案已經說明，不再逐區重複
  const hasData = Boolean(kp ?? nowcast ?? map ?? outlook);
  const night = local.nights[local.tonight];
  const highest = night.darkness !== "none" ? (night.best?.kp ?? night.kp) : null;

  return (
    <div className="space-y-12 lg:space-y-16">
      <AuroraHero
        place={place}
        tonightKp={highest && getDisplayKp(highest.max, highest.stormScale)}
        isDark={night.darkness !== "none"}
        time={loaderData.skyTime.getTime()}
      >
        <h1 className="text-4xl leading-tight font-bold text-balance wrap-anywhere break-keep sm:text-5xl sm:leading-tight">
          <Trans
            t={t}
            i18nKey="title"
            values={{ place: t(`places.${place.id}`) }}
            components={{ wbr: <wbr /> }}
          />
        </h1>
        <p className="max-w-prose leading-relaxed text-pretty">{t("intro")}</p>
        <PlacePicker placeId={place.id} />
        <AuroraAnswer
          place={place}
          night={night}
          nowcast={nowcast}
          seasonStart={climate.season?.start ?? null}
          hasKpForecast={kp !== null}
          hasData={hasData}
        />
      </AuroraHero>
      {hasData && (
        <ContentSection title={t("map.title")}>
          <AuroraFigure map={map} hemisphere={hemisphere} placeId={place.id} />
        </ContentSection>
      )}
      <AuroraNights local={local} place={place} hasKpForecast={kp !== null} />
      <MonthGuide place={place} climate={climate} stormYears={loaderData.stormYears} />
      <PlaceComparison climates={loaderData.climates} placeId={place.id} />
      {(kp || nowcast || Boolean(warnings?.length)) && (
        <KpChart kp={kp} nowcast={nowcast} warnings={warnings} now={now} />
      )}
      {hasData && <OutlookTable outlook={outlook} />}
      <AuroraFaq />
      <AuroraSources
        kpUpdatedAt={kp?.updatedAt}
        mapObservedAt={map?.observedAt}
        cloudsUpdatedAt={loaderData.weatherUpdatedAt}
      />
    </div>
  );
}
