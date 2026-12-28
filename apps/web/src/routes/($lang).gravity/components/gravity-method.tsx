import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

/** 重力數值與起跳條件的出處 */
export function GravityMethod() {
  const { t } = useTranslation("gravity");

  return (
    <ContentSection title={t("method.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="method.gravity"
            components={{
              ratio: (
                <SourceLink href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/planet_table_ratio.html" />
              ),
              notes: (
                <SourceLink href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/planetfact_notes.html" />
              ),
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="method.jump"
            components={{
              height: <SourceLink href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11561012/" />,
            }}
          />
        </p>
      </div>
    </ContentSection>
  );
}
