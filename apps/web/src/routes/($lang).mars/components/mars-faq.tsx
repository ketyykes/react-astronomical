import { Trans, useTranslation } from "react-i18next";

import { ContentSection } from "@/components/content-section";
import { SourceLink } from "@/components/source-link";

const PODCAST = "https://www.nasa.gov/podcasts/houston-we-have-a-podcast/mars-is-hard-heres-why/";

// 鍵對應語系檔答案中的標籤
const QUESTIONS = [
  {
    id: "visited",
    sources: {
      robots: "https://science.nasa.gov/mars/facts/",
      record:
        "https://www.nasa.gov/news-release/nasas-artemis-ii-crew-eclipses-record-for-farthest-human-spaceflight/",
      plan: "https://www.nasa.gov/humans-in-space/humans-to-mars/",
    },
  },
  {
    id: "duration",
    sources: {
      perseverance: "https://science.nasa.gov/mission/mars-2020-perseverance/",
      faster: PODCAST,
    },
  },
  {
    id: "radiation",
    sources: {
      rad: "https://science.nasa.gov/resource/radiation-exposure-comparisons-with-mars-trip-calculation/",
      risk: "https://www.swri.org/newsroom/press-releases/swri-scientists-publish-first-radiation-measurements-the-surface-of-mars",
    },
  },
  {
    id: "landing",
    sources: {
      thin: "https://science.nasa.gov/solar-system/skywatching/night-sky-network/landing-on-mars-a-tricky-feat/",
      density: "https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/",
      minutes:
        "https://science.nasa.gov/planetary-science/programs/mars-exploration/mission-timeline/how-we-land-on-mars/",
      heavy: "https://www.nasa.gov/wp-content/uploads/2024/12/acr24-mars-edl-challenges.pdf",
    },
  },
  {
    id: "return",
    sources: { wait: PODCAST, total: "https://www.nasa.gov/hrp/hazards/" },
  },
] as const;

export function MarsFaq() {
  const { t } = useTranslation("mars");

  return (
    <ContentSection title={t("faq.title")}>
      <div className="space-y-8">
        {QUESTIONS.map(({ id, sources }) => (
          <div key={id}>
            <h3 className="text-lg font-bold text-balance">{t(`faq.${id}.question`)}</h3>
            <p className="mt-2 leading-relaxed text-pretty">
              <Trans
                t={t}
                i18nKey={`faq.${id}.answer`}
                components={Object.fromEntries(
                  Object.entries(sources).map(([tag, href]) => [tag, <SourceLink href={href} />]),
                )}
              />
            </p>
          </div>
        ))}
      </div>
    </ContentSection>
  );
}
