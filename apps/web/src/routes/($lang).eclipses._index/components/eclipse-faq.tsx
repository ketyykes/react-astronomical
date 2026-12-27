import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";

const QUESTIONS = ["safety", "kinds", "frequency"] as const;

export function EclipseFaq() {
  const { t } = useTranslation("eclipses");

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
                  // 不可命名為 link：Trans 會當成 HTML 的空元素而遺失內容
                  nasa: (
                    <a
                      href="https://science.nasa.gov/eclipses/safety/"
                      rel="noreferrer"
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
