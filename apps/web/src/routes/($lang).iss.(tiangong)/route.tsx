import { Trans, useTranslation } from "react-i18next";
import { useLocation, useRevalidator } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getI18nInstance } from "@/i18n/middleware";
import { getStationOrbit, type IssOrbit } from "@/lib/astronomy/iss-orbit.server";
import { getIssPasses, getPassTrack, type IssPass } from "@/lib/astronomy/iss-passes.server";
import { getIssPosition } from "@/lib/astronomy/iss-track";
import { getIssTrack } from "@/lib/astronomy/iss-track.server";
import { getChartTrack, getSkyChartAt } from "@/lib/astronomy/sky-chart.server";
import { getStationFromPathname, STATION_PATHS } from "@/lib/astronomy/station";
import { getTonight } from "@/lib/astronomy/tonight.server";
import { type City, resolveCity } from "@/lib/cities";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import { getCloudCover, getForecast, QUICK_WAIT_MS } from "@/lib/weather.server";
import { getRegionCode, getRegionName } from "@/lib/world/region";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/iss";
import "@/locales/texts/regions";
import "@/locales/texts/sky";
import "@/locales/texts/tiangong";

import type { Route } from "./+types/route";
import { IssAnswer } from "./components/iss-answer";
import { IssFaq } from "./components/iss-faq";
import { IssNow } from "./components/iss-now";
import { IssSource } from "./components/iss-source";
import { PassChart } from "./components/pass-chart";
import { PassTable } from "./components/pass-table";
import { TiangongFaq } from "./components/tiangong-faq";
import { findPassIndex } from "./selected-pass";
import { StationContext } from "./station-context";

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

export async function loader({ url, params, context }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  const station = getStationFromPathname(url.pathname);
  const now = new Date();
  const [orbit, weather] = await Promise.all([
    getStationOrbit(station, now),
    getForecast(city, now, QUICK_WAIT_MS),
  ]);
  if (!orbit) {
    return { station, city, now, forecast: null };
  }

  const passes = getIssPasses(now, city, orbit);
  const selectedIndex = findPassIndex(passes, url.searchParams.get("pass"));
  const selected = passes.at(selectedIndex);

  const track = getIssTrack(now, orbit);
  const { latitude, longitude } = getIssPosition(track, now.getTime());
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const t = getI18nInstance(context).getFixedT(locale, "regions");

  return {
    station,
    city,
    now,
    forecast: {
      orbitEpoch: orbit.epoch,
      passes,
      // 各次過境最高點時的雲量，與 passes 的順序相同；沒有預報時為 null
      clouds: passes.map(({ peak }) => getCloudCover(weather, peak.time)),
      selectedIndex,
      chart: selected ? getPassChart(selected, city, orbit) : null,
      track,
      regionName: getRegionName(t, getRegionCode(latitude, longitude), locale),
    },
  };
}

// 自動重新取得期間的網址與手上的資料
let reloading: {
  path: string;
  data: Awaited<ReturnType<Route.ClientLoaderArgs["serverLoader"]>>;
} | null = null;

/** 自動重新取得失敗時沿用手上的資料，否則斷網一次整頁就會換成錯誤畫面；其他情況與沒有 clientLoader 相同 */
export async function clientLoader({ url, serverLoader }: Route.ClientLoaderArgs) {
  if (reloading?.path !== url.pathname + url.search) {
    return serverLoader();
  }
  const { data } = reloading;
  const newData = await serverLoader().catch(() => null);
  // 來源暫時失效時，手上的軌道資料仍然可用
  return newData?.forecast ? newData : data;
}

export function meta({ params, matches, location }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, iss, tiangong } = resources[locale];
  const origin = getOrigin(matches);
  const isTiangong = getStationFromPathname(location.pathname) === "tiangong";
  const { name, meta } = isTiangong ? tiangong : iss;
  const path = STATION_PATHS[isTiangong ? "tiangong" : "iss"];

  return buildMeta({
    origin,
    path,
    locale,
    title: meta.title,
    description: meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      ...(isTiangong ? [{ name: iss.name, path: STATION_PATHS.iss }] : []),
      { name, path },
    ]),
  });
}

export default function Iss({ loaderData }: Route.ComponentProps) {
  const { t } = useTranslation(["iss", "tiangong", "cities"]);
  const { station, city, now, forecast } = loaderData;
  const isTiangong = station === "tiangong";
  const { pathname, search } = useLocation();
  const { revalidate } = useRevalidator();
  const chart = forecast?.chart;
  const answer = <IssAnswer passes={forecast?.passes ?? null} now={now} city={city} />;

  async function handleReload() {
    reloading = { path: pathname + search, data: loaderData };
    await revalidate();
    reloading = null;
  }

  return (
    // 換另一座太空站時整頁重新開始，不沿用前一座的狀態
    <StationContext key={station} value={station}>
      <div className="space-y-12 lg:space-y-16">
        <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
          <div className="space-y-6">
            <h1 className="text-4xl leading-tight font-bold text-balance min-[20rem]:break-keep sm:text-5xl sm:leading-tight">
              {forecast ? (
                <Trans
                  t={t}
                  i18nKey={isTiangong ? "tiangong:title" : "title"}
                  values={{ city: t(`cities:${city.id}`) }}
                  components={{ wbr: <wbr /> }}
                />
              ) : (
                t(isTiangong ? "tiangong:name" : "name")
              )}
            </h1>
            {forecast && <CityPicker cityId={city.id} resetParam="pass" />}
            {chart && answer}
          </div>
          {/* 沒有星圖時，由答案補上右欄 */}
          {chart ? (
            <PassChart {...chart} isNext={forecast.selectedIndex === 0} now={now} city={city} />
          ) : (
            answer
          )}
        </div>
        {forecast && forecast.passes.length > 0 && (
          <PassTable
            passes={forecast.passes}
            clouds={forecast.clouds}
            selectedIndex={forecast.selectedIndex}
            city={city}
          />
        )}
        {forecast && (
          <IssNow
            track={forecast.track}
            regionName={forecast.regionName}
            now={now}
            city={city}
            onReload={handleReload}
          />
        )}
        {isTiangong ? <TiangongFaq /> : <IssFaq />}
        {forecast && <IssSource orbitEpoch={forecast.orbitEpoch} city={city} />}
      </div>
    </StationContext>
  );
}
