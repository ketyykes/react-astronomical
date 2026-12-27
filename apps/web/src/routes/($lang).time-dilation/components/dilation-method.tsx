import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

/** 公式與距離的出處 */
export function DilationMethod() {
  const { t } = useTranslation("time-dilation");

  return (
    <ContentSection title={t("method.title")}>
      <div className="space-y-3 leading-relaxed text-pretty">
        <p>{t("method.speed")}</p>
        <p>{t("method.gravity")}</p>
        <p>
          <Trans
            t={t}
            i18nKey="method.distances"
            components={{
              proxima: (
                <SourceLink href="https://imagine.gsfc.nasa.gov/features/cosmic/nearest_star_info.html" />
              ),
              trappist: <SourceLink href="https://science.nasa.gov/exoplanets/trappist1/" />,
              center: <SourceLink href="https://arxiv.org/abs/1904.05721" />,
              andromeda: (
                <SourceLink href="https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/" />
              ),
            }}
          />
        </p>
      </div>
    </ContentSection>
  );
}
