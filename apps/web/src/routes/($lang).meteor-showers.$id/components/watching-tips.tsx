import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ContentSection } from "@/components/content-section";
import { useCityPath } from "@/hooks/use-city-path";

const LINK_CLASS =
  "underline decoration-input underline-offset-4 outline-ring hover:decoration-current focus-visible:outline-2";
const TIPS = ["dark", "adapt", "eyes", "wholeSky"] as const;

export function WatchingTips() {
  const { t } = useTranslation("meteors");
  const getCityPath = useCityPath();

  return (
    <ContentSection title={t("detail.tips.title")}>
      <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
        {TIPS.map((id) => (
          <div key={id}>
            <h3 className="font-bold">{t(`detail.tips.${id}.title`)}</h3>
            <p className="mt-1 leading-relaxed text-pretty">
              <Trans
                t={t}
                i18nKey={`detail.tips.${id}.text`}
                components={{
                  weather: <Link to={getCityPath("/stargazing")} className={LINK_CLASS} />,
                  spots: <Link to={getCityPath("/stargazing/taiwan")} className={LINK_CLASS} />,
                }}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
