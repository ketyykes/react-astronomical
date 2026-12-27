import { useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";

// 由畫面中央往外
const PARTS = ["mouth", "rim", "ring"] as const;

export function ViewGuide() {
  const { t } = useTranslation("wormhole");

  return (
    <ContentSection title={t("guide.title")}>
      <dl className="space-y-6">
        {PARTS.map((id) => (
          <div key={id}>
            <dt className="text-lg font-bold text-balance">{t(`guide.${id}.name`)}</dt>
            <dd className="mt-2 leading-relaxed text-pretty">{t(`guide.${id}.description`)}</dd>
          </div>
        ))}
      </dl>
    </ContentSection>
  );
}
