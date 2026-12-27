import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";

const QUESTIONS = ["time", "telescope", "zhr"] as const;

export function MeteorFaq() {
  const { t } = useTranslation("meteors");

  return (
    <ContentSection title={t("faq.title")}>
      <div className="space-y-8">
        {QUESTIONS.map((id) => (
          <div key={id}>
            <h3 className="text-lg font-bold text-balance">{t(`faq.${id}.question`)}</h3>
            <p className="mt-2 leading-relaxed text-pretty">{t(`faq.${id}.answer`)}</p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
