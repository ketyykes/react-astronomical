import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

export function ProbeSources() {
  const { t } = useTranslation("probes");

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.data"
            components={{ nasa: <SourceLink href="https://ssd.jpl.nasa.gov/horizons/" /> }}
          />
        </p>
        <p>{t("sources.updating")}</p>
      </div>
    </ContentSection>
  );
}
