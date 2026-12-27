import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

const VOYAGER_FAQ = "https://science.nasa.gov/mission/voyager/frequently-asked-questions/";

const QUESTIONS = [
  { id: "leaving", source: VOYAGER_FAQ },
  {
    id: "contact",
    source:
      "https://www.nasa.gov/directorates/somd/space-communications-navigation-program/what-is-the-deep-space-network/",
  },
  { id: "destination", source: VOYAGER_FAQ },
] as const;

export function ProbeFaq() {
  const { t } = useTranslation("probes");

  return (
    <ContentSection title={t("faq.title")}>
      <div className="space-y-8">
        {QUESTIONS.map(({ id, source }) => (
          <div key={id}>
            <h3 className="text-lg font-bold text-balance">{t(`faq.${id}.question`)}</h3>
            <p className="mt-2 leading-relaxed text-pretty">
              <Trans
                t={t}
                i18nKey={`faq.${id}.answer`}
                components={{ nasa: <SourceLink href={source} /> }}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
