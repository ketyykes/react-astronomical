import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

export function SolarSystemSources() {
  const { t } = useTranslation("solar-system");

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.positions"
            components={{
              jpl: <SourceLink href="https://ssd.jpl.nasa.gov/planets/approx_pos.html" />,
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
              neptune: <SourceLink href="https://doi.org/10.1093/mnras/stad3761" />,
              poles: <SourceLink href="https://doi.org/10.1007/s10569-017-9805-5" />,
              milkyWay: <SourceLink href="https://svs.gsfc.nasa.gov/4851/" />,
            }}
          />
        </p>
        <p>{t("sources.distances")}</p>
      </div>
    </ContentSection>
  );
}
