import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

const GROUPS = [
  { id: "confirmed", items: ["confirmed.lensing", "confirmed.blackHoles", "confirmed.solutions"] },
  { id: "assumed", items: ["assumed.existence", "assumed.matter", "assumed.stability"] },
] as const;

/** 並列已證實的物理與畫面所依據的假設 */
export function WormholeStatus() {
  const { t } = useTranslation("wormhole");

  return (
    <ContentSection title={t("status.title")}>
      <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
        {GROUPS.map(({ id, items }) => (
          <div key={id}>
            <h3 className="border-b border-foreground pb-2 text-lg font-bold">
              {t(`status.${id}.title`)}
            </h3>
            <ul>
              {items.map((item) => (
                <li key={item} className="border-b py-3 leading-relaxed text-pretty">
                  <Trans
                    t={t}
                    i18nKey={`status.${item}`}
                    components={{
                      lens: <SourceLink href="https://science.nasa.gov/universe/black-holes/" />,
                    }}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
