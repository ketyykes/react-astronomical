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
