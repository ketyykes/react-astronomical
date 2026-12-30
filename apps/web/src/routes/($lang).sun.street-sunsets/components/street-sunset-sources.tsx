import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

import { CWA_FORECASTS } from "../sources";

// 這篇報導附上 2021 年的整年預報
const FORECAST_NEWS = "https://newtalk.tw/news/view/2020-10-26/484803";
const SOURCES = {
  ...CWA_FORECASTS,
  y2021: FORECAST_NEWS,
  y2024: "https://n.yam.com/Article/20240105928140",
  annual: FORECAST_NEWS,
};

export function StreetSunsetSources() {
  const { t } = useTranslation("street-sunsets");
  const links = Object.fromEntries(
    Object.entries(SOURCES).map(([tag, href]) => [tag, <SourceLink key={tag} href={href} />]),
  );

  return (
    <ContentSection title={t("sources.title")}>
      <div className="max-w-prose space-y-3 leading-relaxed text-pretty">
        {(["method", "accuracy", "limits"] as const).map((key) => (
          <p key={key}>
            <Trans t={t} i18nKey={`sources.${key}`} components={links} />
          </p>
        ))}
      </div>
    </ContentSection>
  );
}
