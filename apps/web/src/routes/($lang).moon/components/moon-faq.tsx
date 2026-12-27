import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useEclipsePath } from "@/hooks/use-eclipse-path";

const QUESTIONS = ["phases", "eclipses", "quarters"] as const;

export function MoonFaq() {
  const { t } = useTranslation("moon");
  const getEclipsePath = useEclipsePath();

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
                  eclipses: (
                    <Link
                      to={getEclipsePath()}
                      className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                    />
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
