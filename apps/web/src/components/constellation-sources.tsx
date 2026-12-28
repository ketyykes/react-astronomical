import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

/** 列表頁與星座頁共用的資料來源 */
export function ConstellationSources() {
  const { t } = useTranslation("constellations");

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.lines"
            components={{ celestial: <SourceLink href="https://github.com/ofrohn/d3-celestial" /> }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.stars"
            components={{
              hyg: <SourceLink href="https://github.com/astronexus/HYG-Database" />,
              license: <SourceLink href="https://creativecommons.org/licenses/by-sa/4.0/" />,
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.engine"
            components={{ engine: <SourceLink href="https://github.com/cosinekitty/astronomy" /> }}
          />
        </p>
        <p>{t("sources.origins")}</p>
      </div>
    </ContentSection>
  );
}
