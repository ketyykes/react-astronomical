import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

export function PlanetSources() {
  const { t } = useTranslation("planets");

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
        <p>{t("sources.limits")}</p>
      </div>
    </ContentSection>
  );
}
