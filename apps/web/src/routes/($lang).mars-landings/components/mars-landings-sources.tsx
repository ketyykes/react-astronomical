import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { formatFullDate } from "@/lib/format-time";

export function MarsLandingsSources({ dataDate }: { dataDate: string }) {
  const { t } = useTranslation("mars-landings");
  const { locale } = useLocale();

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.missions"
            values={{ date: formatFullDate(new Date(dataDate), locale, "UTC") }}
            components={{
              nssdc: <SourceLink href="https://nssdc.gsfc.nasa.gov/" />,
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.image"
            components={{
              usgs: (
                <SourceLink href="https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m" />
              ),
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.sunlight"
            components={{ engine: <SourceLink href="https://github.com/cosinekitty/astronomy" /> }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.stars"
            components={{ map: <SourceLink href="https://svs.gsfc.nasa.gov/4851/" /> }}
          />
        </p>
      </div>
    </ContentSection>
  );
}
