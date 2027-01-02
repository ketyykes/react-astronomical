import { memo, useMemo } from "react";
import { Trans, useTranslation } from "react-i18next";
import type { ShouldRevalidateFunctionArgs } from "react-router";

import { CityPicker } from "@/components/city-picker";
import { SkyChartFigure } from "@/components/sky-chart/sky-chart";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { drawSky, getMoonLight } from "@/lib/astronomy/sky-frame";
import { getNoonToNoon, parseMoment } from "@/lib/astronomy/sky-time";
import { getSkyView } from "@/lib/astronomy/sky-view";
import { resolveCity } from "@/lib/cities";
import { formatDate, formatFullDate, formatTime } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/cities";
import "@/locales/texts/sky";
import "@/locales/texts/sky-chart";

import type { Route } from "./+types/route";
import { BrightestList } from "./components/brightest-list";
import { LookAround } from "./components/look-around";
import { LookUp } from "./components/look-up";
import { MomentForm } from "./components/moment-form";
import { SkyAnswer } from "./components/sky-answer";
import { SkyFaq } from "./components/sky-faq";
import { SkySources } from "./components/sky-sources";
import { TimeControls } from "./components/time-controls";
import { getSkyPage } from "./sky-page.server";
import { useSkyTime } from "./use-sky-time";
import { useStarData } from "./use-star-data";

// 其他內容改變時不必重畫
const Chart = memo(SkyChartFigure);

export function loader({ url }: Route.LoaderArgs) {
  return getSkyPage(new Date(), url.searchParams);
}

// 同一天裡換時刻，星空在瀏覽器裡計算，不必重新請求
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  const [current, next] = [currentUrl, nextUrl].map(({ searchParams }) => {
    const { timeZone } = resolveCity(searchParams.get("city"));
    const moment = parseMoment(searchParams);
    return moment && getNoonToNoon(moment, timeZone).start;
  });
  const isSameDay =
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.searchParams.get("city") === nextUrl.searchParams.get("city") &&
    current !== null &&
    current === next &&
    // 沒有寫時刻的網址，由伺服器決定時刻
    nextUrl.searchParams.has("time");
  return !isSameDay && defaultShouldRevalidate;
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, "sky-chart": texts } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/sky";

  return buildMeta({
    origin,
    path,
    locale,
    title: texts.meta.title,
    description: texts.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: texts.name, path },
    ]),
  });
}

export default function Sky({ loaderData: page }: Route.ComponentProps) {
  const { t } = useTranslation(["sky-chart", "cities"]);
  const { locale } = useLocale();
  const { city, now, frame } = page;
  const skyTime = useSkyTime(page);
  const isTimeChanged = skyTime.time !== page.time;
  const { stars, load: loadStars, hasFailed } = useStarData(isTimeChanged);

  // 沒有換時刻，或恆星資料還沒下載完時，用伺服器畫好的
  const { time, chart, view } = useMemo(() => {
    if (skyTime.time === page.time || !stars) return page;
    return {
      time: skyTime.time,
      chart: drawSky(stars, frame, skyTime.time),
      view: getSkyView(stars, frame, skyTime.time),
    };
  }, [page, stars, frame, skyTime.time]);
  const moon = useMemo(() => {
    const { phaseAngle, illumination } = getMoonLight(frame, time);
    // 圖上只分得出盈虧
    return {
      phase: phaseAngle < 180 ? ("waxingGibbous" as const) : ("waningGibbous" as const),
      illumination,
    };
  }, [frame, time]);

  const date = new Date(time);
  const isThisYear =
    formatFullDate(date, "en", city.timeZone).slice(-4) ===
    formatFullDate(now, "en", city.timeZone).slice(-4);
  const values = {
    city: t(`cities:${city.id}`),
    date: (isThisYear ? formatDate : formatFullDate)(date, locale, city.timeZone),
    time: formatTime(date, locale, city.timeZone),
  };

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:items-center">
        <div className="space-y-6">
          <h1 className="text-4xl leading-tight font-bold text-balance break-keep wrap-anywhere sm:text-5xl sm:leading-tight">
            <Trans
              t={t}
              i18nKey={page.isLive && time === page.time ? "title.now" : "title.at"}
              values={values}
              components={{ wbr: <wbr /> }}
            />
          </h1>
          <CityPicker cityId={city.id} />
          <MomentForm
            moment={skyTime.moment}
            onChange={skyTime.setMoment}
            onReset={skyTime.reset}
          />
          <SkyAnswer
            view={view}
            frame={frame}
            time={time}
            city={city}
            isSettled={skyTime.isSettled}
          />
        </div>
        <div className="space-y-6">
          <TimeControls
            frame={frame}
            skyTime={skyTime}
            city={city}
            onPrepare={loadStars}
            hasFailed={hasFailed && isTimeChanged}
          />
          <Chart
            chart={chart}
            moon={moon}
            city={city}
            label={t("chart.label", values)}
            caption={t("chart.moment", values)}
          />
        </div>
      </div>
      <LookUp
        page={page}
        time={time}
        stars={stars}
        skyTime={skyTime}
        onPrepare={loadStars}
        hasFailed={hasFailed}
      />
      <BrightestList view={view} />
      <LookAround view={view} />
      <SkyFaq />
      <SkySources />
    </div>
  );
}
