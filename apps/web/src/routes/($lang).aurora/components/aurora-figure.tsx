import { Trans, useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";

import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import type { AuroraPlaceId } from "@/lib/aurora/places";
import type { Hemisphere } from "@/lib/aurora/polar-map";
import { formatDate, formatTime } from "@/lib/format-time";

import { PAGE_TIME_ZONES } from "../aurora-format";
import { OFFICIAL_PAGES } from "./official-pages";
import { type PolarMapData, PolarMap, PolarMapLegend } from "./polar-map";

/** 極區地圖與切換半球的連結；map 為 null 時改為說明暫時取不到 */
export function AuroraFigure({
  map,
  hemisphere,
  placeId,
}: {
  map: (PolarMapData & { forecastAt: Date }) | null;
  hemisphere: Hemisphere;
  placeId: AuroraPlaceId;
}) {
  const { t } = useTranslation("aurora");
  const { locale } = useLocale();

  if (!map) {
    return (
      <p className="max-w-prose leading-relaxed text-pretty">
        <Trans
          t={t}
          i18nKey="map.missing"
          components={{ map: <SourceLink href={OFFICIAL_PAGES.map} /> }}
        />
      </p>
    );
  }

  const timeZone = PAGE_TIME_ZONES[locale];
  const time = formatTime(map.forecastAt, locale, timeZone);

  return (
    <div className="w-full max-w-xl">
      <HemisphereNavigation hemisphere={hemisphere} />
      <figure className="mt-4">
        <PolarMap map={map} hemisphere={hemisphere} placeId={placeId} time={time} />
        <figcaption className="mt-4 text-sm text-muted-foreground">
          <PolarMapLegend />
          <p className="mt-3 leading-relaxed text-pretty">
            {t("map.caption", { date: formatDate(map.forecastAt, locale, timeZone), time })}
            {map.areas.length === 0 && ` ${t("map.low")}`}
          </p>
        </figcaption>
      </figure>
    </div>
  );
}

/** 以連結切換，網址可分享，沒有 JavaScript 也能用 */
function HemisphereNavigation({ hemisphere }: { hemisphere: Hemisphere }) {
  const { t } = useTranslation("aurora");
  const [searchParams] = useSearchParams();

  function getLink(target: Hemisphere) {
    const params = new URLSearchParams(searchParams);
    params.set("hemisphere", target);
    return { search: params.toString() };
  }

  return (
    <nav aria-label={t("map.navigation")} className="flex">
      {(["north", "south"] as const).map((target) => (
        <Link
          key={target}
          to={getLink(target)}
          preventScrollReset
          aria-current={target === hemisphere ? "true" : undefined}
          className="flex h-11 items-center border border-input px-4 text-sm outline-none not-first:-ml-px hover:bg-muted focus-visible:z-10 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 aria-current:border-foreground aria-current:bg-foreground aria-current:text-background"
        >
          {t(`map.hemispheres.${target}`)}
        </Link>
      ))}
    </nav>
  );
}
