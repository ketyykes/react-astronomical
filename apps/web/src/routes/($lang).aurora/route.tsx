import { useTranslation } from "react-i18next";

import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getAuroraForecast } from "@/lib/aurora/aurora-forecast.server";
import { getCoastline } from "@/lib/aurora/coastline";
import { type AuroraPlace, resolveAuroraPlace } from "@/lib/aurora/places";
import type { Hemisphere } from "@/lib/aurora/polar-map";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/aurora";

import type { Route } from "./+types/route";
import { AuroraAnswer } from "./components/aurora-answer";
import { AuroraFaq } from "./components/aurora-faq";
import { AuroraFigure } from "./components/aurora-figure";
import { AuroraNights } from "./components/aurora-nights";
import { AuroraSources } from "./components/aurora-sources";
import { KpChart } from "./components/kp-chart";
import { OutlookTable } from "./components/outlook-table";
import { getDarkArea } from "./dark-area.server";
import { getLocalNights } from "./local-nights.server";

const DAY = 86_400_000;

/** 網址沒有指定半球時，使用所選地點所在的半球 */
function resolveHemisphere(value: string | null, place: AuroraPlace): Hemisphere {
  if (value === "north" || value === "south") {
    return value;
  }
  return place.latitude > 0 ? "north" : "south";
}

export async function loader({ url }: Route.LoaderArgs) {
  const place = resolveAuroraPlace(url.searchParams.get("place"));
  const hemisphere = resolveHemisphere(url.searchParams.get("hemisphere"), place);
  const now = new Date();
  const { kp, map, outlook, nights } = await getAuroraForecast(now, place);

  return {
    place,
    hemisphere,
    now,
    // 圖從昨天開始，更早的不必傳給瀏覽器；兩天足以涵蓋各時區的昨天
    kp: kp && {
      ...kp,
      periods: kp.periods.filter(({ end }) => now.getTime() - end.getTime() < 2 * DAY),
    },
    // 海岸線與天黑的範圍在伺服器算好，瀏覽器不必下載世界地圖
    map: map && {
      observedAt: map.observedAt,
      forecastAt: map.forecastAt,
      areas: map.areas[hemisphere],
      coastline: getCoastline(hemisphere),
      darkArea: getDarkArea(now, hemisphere),
    },
    outlook,
    local: getLocalNights({ nights, map }, place, now),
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
  const { place, hemisphere, now, kp, map, outlook, local } = loaderData;
  // 全部取不到時，開頭的答案已經說明，不再逐區重複
  const hasData = Boolean(kp ?? map ?? outlook);

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("name")}
          </h1>
          {hasData && <AuroraAnswer kp={kp} />}
        </div>
        {/* 沒有地圖可畫時，由答案補上右欄 */}
        {hasData ? (
          <AuroraFigure map={map} hemisphere={hemisphere} placeId={place.id} />
        ) : (
          <AuroraAnswer kp={null} isAllMissing />
        )}
      </div>
      <AuroraNights local={local} place={place} hasKpForecast={kp !== null} />
      {kp && <KpChart kp={kp} now={now} />}
      {hasData && <OutlookTable outlook={outlook} />}
      <AuroraFaq />
      <AuroraSources kpUpdatedAt={kp?.updatedAt} mapObservedAt={map?.observedAt} />
    </div>
  );
}
