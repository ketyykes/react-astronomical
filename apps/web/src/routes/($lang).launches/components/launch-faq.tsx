import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

const QUESTIONS = ["delays", "webcast", "taiwan"] as const;

export function LaunchFaq() {
  const { t } = useTranslation("launches");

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
                  winds: (
                    <SourceLink href="https://science.nasa.gov/blogs/dscovr/2015/02/10/high-winds-cancel-todays-launch-attempt/" />
                  ),
                  scrub: <SourceLink href="https://www.popsci.com/why-scrub-rocket-launch/" />,
                  nasa: <SourceLink href="https://plus.nasa.gov/" />,
                  spacex: <SourceLink href="https://www.spacex.com/launches" />,
                  spaceLaunchNow: <SourceLink href="https://spacelaunchnow.app/" />,
                  pts: <SourceLink href="https://news.pts.org.tw/article/707963" />,
                }}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
