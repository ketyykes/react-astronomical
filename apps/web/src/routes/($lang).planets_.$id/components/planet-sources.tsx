import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";
import { useLocale } from "@/hooks/use-locale";
import type { TelescopePlanet } from "@/lib/astronomy/telescope-view.server";

const FACTS_URLS: Record<TelescopePlanet, string> = {
  mercury: "https://science.nasa.gov/mercury/facts/",
  venus: "https://science.nasa.gov/venus/venus-facts/",
  jupiter: "https://science.nasa.gov/jupiter/jupiter-facts/",
  saturn: "https://science.nasa.gov/saturn/facts/",
  uranus: "https://science.nasa.gov/uranus/facts/",
  neptune: "https://science.nasa.gov/neptune/neptune-facts/",
};

export function PlanetSources({ id, isTonight }: { id: TelescopePlanet; isTonight: boolean }) {
  const { t } = useTranslation("planet-pages");
  const { locale } = useLocale();
  const getCityPath = useCityPath();
  const hasFinder = id === "uranus" || id === "neptune";

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.engine"
            components={{
              engine: <SourceLink href="https://github.com/cosinekitty/astronomy" />,
              horizons: <SourceLink href="https://ssd.jpl.nasa.gov/horizons/" />,
            }}
          />
          {id === "jupiter" && `${locale === "en" ? " " : ""}${t("sources.moons")}`}
        </p>
        {!hasFinder && (
          <p>
            <Trans
              t={t}
              i18nKey="sources.textures"
              components={{
                textures: <SourceLink href="https://www.solarsystemscope.com/textures/" />,
                license: <SourceLink href="https://creativecommons.org/licenses/by/4.0/" />,
              }}
            />
          </p>
        )}
        {hasFinder && (
          <p>
            <Trans
              t={t}
              i18nKey="sources.finder"
              components={{
                hyg: <SourceLink href="https://github.com/astronexus/HYG-Database" />,
                license: <SourceLink href="https://creativecommons.org/licenses/by-sa/4.0/" />,
                celestial: <SourceLink href="https://github.com/ofrohn/d3-celestial" />,
              }}
            />
          </p>
        )}
        <p>
          <Trans
            t={t}
            i18nKey="sources.nasa"
            components={{ nasa: <SourceLink href={FACTS_URLS[id]} /> }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.rules"
            components={{
              planets: (
                <Link
                  to={getCityPath("/planets")}
                  className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                />
              ),
            }}
          />
        </p>
        {isTonight && (
          <p>
            <Trans
              t={t}
              i18nKey="sources.weather"
              components={{
                met: (
                  <SourceLink href="https://api.met.no/weatherapi/locationforecast/2.0/documentation" />
                ),
                license: <SourceLink href="https://creativecommons.org/licenses/by/4.0/" />,
              }}
            />
          </p>
        )}
      </div>
    </ContentSection>
  );
}
