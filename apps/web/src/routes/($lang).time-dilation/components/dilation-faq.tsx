import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

const QUESTIONS = ["real", "feeling", "limit"] as const;

export function DilationFaq() {
  const { t } = useTranslation("time-dilation");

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
                  nist: (
                    <SourceLink href="https://www.nist.gov/news-events/news/2010/09/nist-pair-aluminum-atomic-clocks-reveal-einsteins-relativity-personal-scale" />
                  ),
                  nasa: (
                    <SourceLink href="https://imagine.gsfc.nasa.gov/features/cosmic/nearest_star_info.html" />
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
