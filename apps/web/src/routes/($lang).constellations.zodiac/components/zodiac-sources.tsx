import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

export function ZodiacSources() {
  const { t } = useTranslation("zodiac");

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.method"
            components={{
              engine: <SourceLink href="https://github.com/cosinekitty/astronomy" />,
              earthsky: (
                <SourceLink href="https://earthsky.org/astronomy-essentials/dates-of-suns-entry-into-each-constellation-of-the-zodiac/" />
              ),
            }}
          />
        </p>
        <p>{t("sources.signs")}</p>
      </div>
    </ContentSection>
  );
}
