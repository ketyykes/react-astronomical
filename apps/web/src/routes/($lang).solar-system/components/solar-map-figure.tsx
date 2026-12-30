import { useId, useMemo } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import { getEclipticConstellation } from "@/lib/astronomy/ecliptic-constellations";
import { getExtremes, getPlanetPositions, type PlanetPosition } from "@/lib/astronomy/solar-system";
import { formatFullDate } from "@/lib/format-time";

import { getOrbits } from "../map-scale";
import { getNoon } from "../solar-system-date";
import { SolarMap } from "./solar-map";

export const MAP_SCALES = ["compressed", "true"] as const;

export type MapScale = (typeof MAP_SCALES)[number];

/** 俯瞰圖與距離比例的切換 */
export function SolarMapFigure({
  day,
  positions,
  scale,
  onScaleChange,
}: {
  day: number;
  positions: PlanetPosition[];
  scale: MapScale;
  onScaleChange: (scale: MapScale) => void;
}) {
  const { t } = useTranslation(["solar-system", "sky"]);
  const { locale } = useLocale();
  const labelId = useId();
  const descriptionId = useId();
  const date = getNoon(day);
  const year = date.getUTCFullYear();
  const orbits = useMemo(() => getOrbits(new Date(Date.UTC(year, 6))), [year]);

  const directions = getPlanetPositions(date).map(({ id, longitude }) =>
    t("map.direction", {
      planet: t(`names.${id}`),
      constellation: t(`sky:constellations.${getEclipticConstellation(longitude)}`),
    }),
  );

  return (
    <div className="@container mx-auto w-full max-w-160">
      <SolarMap
        positions={positions}
        orbits={orbits}
        nearest={getExtremes(positions).nearest.id}
        isTrueScale={scale === "true"}
        label={t("map.label", { date: formatFullDate(date, locale, "UTC") })}
        descriptionId={descriptionId}
      />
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
        <div role="group" aria-labelledby={labelId} className="flex max-[22.4rem]:flex-wrap">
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
    </div>
  );
}

/** 圖說；手機上放在日期控制之後，調整日期時才看得到圖 */
export function SolarMapNotes({ scale }: { scale: MapScale }) {
  const { t } = useTranslation(["solar-system", "planets"]);
  const getCityPath = useCityPath();

  return (
    <div className="@container mx-auto w-full max-w-160 space-y-3 text-sm leading-relaxed text-pretty text-muted-foreground">
      <p>{t(`map.notes.${scale}`)}</p>
      <p>{t("map.caption")}</p>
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
          {t("planets:exoplanets")}
        </Link>
      </p>
    </div>
  );
}
