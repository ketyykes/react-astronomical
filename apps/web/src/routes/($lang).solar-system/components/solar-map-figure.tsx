import { type ReactNode, type RefObject, useId } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { getEclipticConstellation } from "@/lib/astronomy/ecliptic-constellations";
import { getExtremes, getPlanetPositions, type PlanetPosition } from "@/lib/astronomy/solar-system";
import { formatFullDate } from "@/lib/format-time";

import type { PlanetOrbit } from "../map-scale";
import { getNoon } from "../solar-system-date";
import type { Orrery } from "../use-orrery";
import { OrreryCaption, OrreryFocusPicker, OrreryStage } from "./orrery-controls";
import { SolarMap } from "./solar-map";

export const MAP_SCALES = ["compressed", "true"] as const;

export type MapScale = (typeof MAP_SCALES)[number];

/** 太陽系的圖、距離比例的切換與靠近看哪顆行星 */
export function SolarMapFigure({
  day,
  positions,
  orbits,
  trueness,
  scale,
  onScaleChange,
  mapRef,
  orrery,
  isPlaying,
}: {
  day: number;
  positions: PlanetPosition[];
  orbits: PlanetOrbit[];
  trueness: number;
  scale: MapScale;
  onScaleChange: (scale: MapScale) => void;
  mapRef: RefObject<SVGSVGElement | null>;
  orrery: Orrery;
  isPlaying: boolean;
}) {
  const { t } = useTranslation(["solar-system", "sky"]);
  const { locale } = useLocale();
  const labelId = useId();
  const descriptionId = useId();
  const date = getNoon(day);

  const directions = getPlanetPositions(date).map(({ id, longitude }) =>
    t("map.direction", {
      planet: t(`names.${id}`),
      constellation: t(`sky:constellations.${getEclipticConstellation(longitude)}`),
    }),
  );

  return (
    <div className="@container mx-auto w-full max-w-160">
      <div className="relative">
        <SolarMap
          ref={mapRef}
          positions={positions}
          orbits={orbits}
          nearest={getExtremes(positions).nearest.id}
          trueness={trueness}
          pose={orrery.pose}
          isCloseUp={orrery.focus !== null}
          label={t("map.label", { date: formatFullDate(date, locale, "UTC") })}
          descriptionId={descriptionId}
        />
        <OrreryStage orrery={orrery} mapRef={mapRef} />
        <OrreryCaption focus={orrery.focus} day={day} isPlaying={isPlaying} />
      </div>
      <p id={descriptionId} className="sr-only">
        {t("map.directions", { planets: new Intl.ListFormat(locale).format(directions) })}
      </p>
      <div
        data-md-skip
        className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm noscript:hidden"
      >
        <span id={labelId} className="text-muted-foreground">
          {t("map.scale")}
        </span>
        <div role="group" aria-labelledby={labelId} className="flex max-[20rem]:flex-wrap">
          {MAP_SCALES.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={scale === id}
              onClick={() => onScaleChange(id)}
              className="h-11 cursor-pointer border border-input px-4 outline-ring not-first:-ml-px hover:bg-secondary focus-visible:z-10 focus-visible:outline-2 aria-pressed:z-10 aria-pressed:border-foreground aria-pressed:font-bold"
            >
              {t(`map.scales.${id}`)}
            </button>
          ))}
        </div>
      </div>
      <OrreryFocusPicker orrery={orrery} />
    </div>
  );
}

/** 圖說；手機上放在日期控制之後，調整日期時才看得到圖 */
export function SolarMapNotes({ scale, children }: { scale: MapScale; children: ReactNode }) {
  const { t } = useTranslation("solar-system");
  const getCityPath = useCityPath();

  return (
    <div className="@container mx-auto w-full max-w-160 space-y-3 text-sm leading-relaxed text-pretty text-muted-foreground">
      <p>{t(`map.notes.${scale}`)}</p>
      <p>{t("map.caption")}</p>
      {children}
      {/* 圖夠寬時才會標出星座 */}
      <p className="hidden @min-[32.5rem]:block">
        <Trans
          t={t}
          i18nKey="map.ring"
          components={{
            constellations: (
              <Link
                to={getCityPath("/constellations")}
                className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
              />
            ),
          }}
        />
      </p>
      <p>
        <Link
          to={getCityPath("/asteroids")}
          className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("asteroids")}
        </Link>
      </p>
      <p>
        <Link
          to={getCityPath("/exoplanets")}
          className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
        >
          {t("exoplanets")}
        </Link>
      </p>
    </div>
  );
}
