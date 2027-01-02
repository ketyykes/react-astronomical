import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";

export function PlanetSources() {
  const { t } = useTranslation("planets");
  const getCityPath = useCityPath();

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.engine"
            components={{ engine: <SourceLink href="https://github.com/cosinekitty/astronomy" /> }}
          />
        </p>
        <p>{t("sources.rules")}</p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.weather"
            components={{
              met: (
                <SourceLink href="https://api.met.no/weatherapi/locationforecast/2.0/documentation" />
              ),
              license: <SourceLink href="https://creativecommons.org/licenses/by/4.0/" />,
              stargazing: (
                <Link
                  to={getCityPath("/stargazing")}
                  className="underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                />
              ),
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.surfaces"
            components={{
              textures: <SourceLink href="https://www.solarsystemscope.com/textures/" />,
              license: <SourceLink href="https://creativecommons.org/licenses/by/4.0/" />,
              mars: (
                <SourceLink href="https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m" />
              ),
            }}
          />
        </p>
        <p>{t("sources.limits")}</p>
      </div>
    </ContentSection>
  );
}
