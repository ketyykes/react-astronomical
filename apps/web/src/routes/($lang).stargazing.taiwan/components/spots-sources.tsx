import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";
import { useCityPath } from "@/hooks/use-city-path";

/** MET Norway 的授權條件：標示來源、連到授權，並說明資料經過整理 */
export function SpotsSources() {
  const { t } = useTranslation("stargazing-spots");
  const getCityPath = useCityPath();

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
              stargazing: (
                <Link
                  to={getCityPath("/stargazing")}
                  className="underline decoration-border underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2"
                />
              ),
            }}
          />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="sources.places"
            components={{
              cwa: <SourceLink href="https://www.cwa.gov.tw/V8/C/L/StarView/StarView.html" />,
            }}
          />
        </p>
        <p>{t("sources.limits")}</p>
      </div>
    </ContentSection>
  );
}
