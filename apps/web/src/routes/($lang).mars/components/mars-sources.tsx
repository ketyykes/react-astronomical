import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

export function MarsSources() {
  const { t } = useTranslation("mars");

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.positions"
            components={{ engine: <SourceLink href="https://github.com/cosinekitty/astronomy" /> }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.surface"
            components={{
              viking: (
                <SourceLink href="https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m" />
              ),
              mola: (
                <SourceLink href="https://astrogeology.usgs.gov/search/map/mars_mgs_mola_dem_463m" />
              ),
              names: <SourceLink href="https://planetarynames.wr.usgs.gov/Page/MARS/target" />,
              valles: (
                <SourceLink href="https://science.nasa.gov/resource/valles-marineris-the-grand-canyon-of-mars/" />
              ),
              hellas: (
                <SourceLink href="https://www.esa.int/Science_Exploration/Space_Science/Mars_Express/Clouds_and_craters_on_Mars" />
              ),
              cap: <SourceLink href="https://marsed.asu.edu/mep/ice/polar-caps/planum-boreum" />,
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.windows"
            components={{
              nasa: (
                <SourceLink href="https://science.nasa.gov/planetary-science/programs/mars-exploration/mission-timeline/" />
              ),
              handbook: <SourceLink href="https://ntrs.nasa.gov/citations/20100037210" />,
            }}
          />
        </p>
      </div>
    </ContentSection>
  );
}
