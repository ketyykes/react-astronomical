import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

/** MET Norway 的授權條件：標示來源、連到授權，並說明資料經過整理 */
export function StargazingSources() {
  const { t } = useTranslation("stargazing");

  return (
    <ContentSection title={t("sources.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>
          <Trans
            t={t}
            i18nKey="sources.weather"
            components={{
              met: (
                <SourceLink href="https://api.met.no/weatherapi/locationforecast/2.0/documentation" />
              ),
              license: <SourceLink href="https://creativecommons.org/licenses/by/4.0/" />,
            }}
          />
        </p>
        <p>{t("sources.interval")}</p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.computed"
            components={{ engine: <SourceLink href="https://github.com/cosinekitty/astronomy" /> }}
          />
        </p>
        <p>{t("sources.limits")}</p>
      </div>
    </ContentSection>
  );
}
