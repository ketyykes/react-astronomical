import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ExperimentImage } from "@/components/experiments";
import { useCityPath } from "@/hooks/use-city-path";

import { ExoplanetGlyph, SolarSystemGlyph } from "./map-glyphs";

const MAPS = [
  { id: "moon", path: "/moon-landings", image: "/moon-globe.webp" },
  { id: "mars", path: "/mars-landings", image: "/mars-globe.webp" },
  { id: "solarSystem", path: "/solar-system", image: SolarSystemGlyph },
  { id: "exoplanets", path: "/exoplanets", image: ExoplanetGlyph },
] as const;

/** 可以互動的月球、火星、太陽系與系外行星 */
export function SpaceMaps() {
  const { t } = useTranslation("home");
  const getCityPath = useCityPath();
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="border-t pt-8">
      <h2 id={titleId} className="text-2xl font-bold">
        {t("maps.title")}
      </h2>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 lg:grid-cols-4">
        {MAPS.map(({ id, path, image }) => (
          // 連結的點擊範圍涵蓋整個項目
          <li key={id} className="group relative">
            <ExperimentImage image={image} isLazy />
            <h3 className="mt-3 font-bold sm:text-lg">
              <Link
                to={getCityPath(path)}
                className="underline decoration-border underline-offset-4 outline-ring group-hover:decoration-current after:absolute after:inset-0 focus-visible:outline-2"
              >
                {t(`maps.${id}`)}
              </Link>
            </h3>
          </li>
        ))}
      </ul>
    </section>
  );
}
