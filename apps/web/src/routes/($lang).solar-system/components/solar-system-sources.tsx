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
        <p>{t("sources.distances")}</p>
      </div>
    </ContentSection>
  );
}
