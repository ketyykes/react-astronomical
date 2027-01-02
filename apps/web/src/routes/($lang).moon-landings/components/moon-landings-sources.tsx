import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useLocale } from "@/hooks/use-locale";
import { formatFullDate } from "@/lib/format-time";

export function MoonLandingsSources({ dataDate }: { dataDate: string }) {
  const { t } = useTranslation("moon-landings");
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
              nssdc: (
                <SourceLink href="https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_artifact_impacts.html" />
              ),
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.image"
            components={{ svs: <SourceLink href="https://svs.gsfc.nasa.gov/4720" /> }}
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
