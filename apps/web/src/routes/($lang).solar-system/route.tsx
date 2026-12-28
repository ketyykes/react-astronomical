import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ShouldRevalidateFunctionArgs } from "react-router";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { useLocale } from "@/hooks/use-locale";
import { DEFAULT_LOCALE, parseLocalePrefix } from "@/i18n/config";
import { getPlanetPositions } from "@/lib/astronomy/solar-system";
import { resolveCity } from "@/lib/cities";
import { getLocalDate } from "@/lib/format-time";
import { buildBreadcrumbs, buildMeta, getOrigin } from "@/lib/seo";
import resources from "@/locales";
import "@/locales/texts/planets";
import "@/locales/texts/sky";
import "@/locales/texts/solar-system";

import type { Route } from "./+types/route";
import { DateControls } from "./components/date-controls";
import { DistanceTable } from "./components/distance-table";
import { type MapScale, SolarMapFigure, SolarMapNotes } from "./components/solar-map-figure";
import { SolarSystemFaq } from "./components/solar-system-faq";
import { SolarSystemSources } from "./components/solar-system-sources";
import { getAnswer } from "./format-solar-system";
import { getNoon } from "./solar-system-date";
import { useSelectedDay } from "./use-selected-day";

export function loader({ url }: Route.LoaderArgs) {
  const city = resolveCity(url.searchParams.get("city"));
  return { today: getLocalDate(new Date(), city.timeZone) };
}

// 選日期只改變網址，位置都在瀏覽器裡計算，不必重新請求
export function shouldRevalidate({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname !== nextUrl.pathname && defaultShouldRevalidate;
}

export function meta({ params, matches }: Route.MetaArgs) {
  const locale = parseLocalePrefix(params.lang) ?? DEFAULT_LOCALE;
  const { common, planets, "solar-system": page } = resources[locale];
  const origin = getOrigin(matches);
  const path = "/solar-system";

  return buildMeta({
    origin,
    path,
    locale,
    title: page.meta.title,
    description: page.meta.description,
    jsonLd: buildBreadcrumbs(origin, locale, [
      { name: common.site.name, path: "/" },
      { name: planets.name, path: "/planets" },
      { name: page.name, path },
    ]),
  });
}

export default function SolarSystem({ loaderData: { today } }: Route.ComponentProps) {
  const { t } = useTranslation(["solar-system", "planets"]);
  const { locale } = useLocale();
  const selection = useSelectedDay(today);
  const [scale, setScale] = useState<MapScale>("compressed");
  const { day, position, urlDay } = selection;
  const getDayAnswer = (value: number) =>
    getAnswer(t, value, getPlanetPositions(getNoon(value)), locale);
  // 剛開啟頁面時不播報，日期寫入網址後才播報；播放中不會寫入，因此也不會播報
  const [initialDay] = useState(urlDay);
  const [hasChanged, setHasChanged] = useState(false);
  if (!hasChanged && urlDay !== initialDay) {
    setHasChanged(true);
  }

  return (
    <div className="space-y-12 lg:space-y-16">
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[5fr_7fr] lg:grid-rows-[auto_1fr_auto]">
        <div className="space-y-3 lg:pt-8">
          <Breadcrumbs parent={{ path: "/planets", name: t("planets:name") }} current={t("name")} />
          <h1 className="text-4xl leading-tight font-bold text-balance sm:text-5xl sm:leading-tight">
            {t("title")}
          </h1>
          {/* 內距放在外層，預留的高度才剛好是整數行 */}
          <div className="pt-3">
            <p className="min-h-[3lh] max-w-prose [&:lang(en)]:min-h-[5lh] sm:[&:lang(en)]:min-h-[4lh] text-lg leading-relaxed text-pretty tabular-nums">
              {getDayAnswer(day)}
            </p>
          </div>
          <p role="status" className="sr-only">
            {hasChanged && getDayAnswer(urlDay)}
          </p>
        </div>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <SolarMapFigure
            day={day}
            positions={getPlanetPositions(getNoon(position))}
            scale={scale}
            onScaleChange={setScale}
          />
        </div>
        <DateControls selection={selection} />
        <div className="lg:col-start-2 lg:-mt-5">
          <SolarMapNotes scale={scale} />
        </div>
      </div>
      <DistanceTable day={day} />
      <SolarSystemFaq />
      <SolarSystemSources />
    </div>
  );
}
