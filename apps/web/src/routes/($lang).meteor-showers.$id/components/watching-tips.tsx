import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";

const TIPS = ["dark", "adapt", "eyes", "wholeSky"] as const;

export function WatchingTips() {
  const { t } = useTranslation("meteors");

  return (
    <ContentSection title={t("detail.tips.title")}>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {TIPS.map((id) => (
          <div key={id}>
            <h3 className="font-bold">{t(`detail.tips.${id}.title`)}</h3>
            <p className="mt-1 leading-relaxed text-pretty">{t(`detail.tips.${id}.text`)}</p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
