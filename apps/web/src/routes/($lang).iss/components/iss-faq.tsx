import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

const QUESTIONS = ["look", "plane", "vanish", "gaps", "orbit"] as const;

export function IssFaq() {
  const { t } = useTranslation("iss");

  return (
    <ContentSection title={t("faq.title")}>
      <div className="space-y-8">
        {QUESTIONS.map((id) => (
          <div key={id}>
            <h3 className="text-lg font-bold text-balance">{t(`faq.${id}.question`)}</h3>
            <p className="mt-2 leading-relaxed text-pretty">
              <Trans
                t={t}
                i18nKey={`faq.${id}.answer`}
                components={{
                  brightness: (
                    <SourceLink href="https://www.nasa.gov/news-release/spot-the-space-station-over-your-backyard-with-new-nasa-service/" />
                  ),
                  sunrises: (
                    <SourceLink href="https://science.nasa.gov/earth/earth-observatory/sunset-from-the-international-space-station-44267/" />
                  ),
                  spot: <SourceLink href="https://www.nasa.gov/spot-the-station/" />,
                  faq: (
                    <SourceLink href="https://www.nasa.gov/missions/station/spot-the-station-frequently-asked-questions/" />
                  ),
                }}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
